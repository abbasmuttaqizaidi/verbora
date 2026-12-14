import { supabase } from '../lib/supabase'
import { executeQuery } from './client'
import {
  ApiResponse,
  CreateLeadInput,
  Lead,
  LeadStats,
  LeadStatus,
  LeadSummary,
  LeadType,
  LeadsPageResult,
} from '../types/database'

const LEAD_SUMMARY_COLUMNS = 'id,created_at,lead_type,name,email,phone,course,time_slot,source,status'
const LEAD_DETAIL_COLUMNS =
  'id,created_at,lead_type,name,email,phone,course,time_slot,goal,message,source,notes,status'

export const LEADS_PAGE_SIZE = 20

export const COMM_GYM_LEAD_FILTER =
  'lead_type.eq.comm-gym,source.eq.comm-gym,course.eq.Communication Gym'
export const CONTEST_LEAD_FILTER =
  'lead_type.eq.contest,source.eq.contest'

export type LeadTypeFilter = 'all' | LeadType

export function isCommGymLead(
  lead: Pick<LeadSummary, 'lead_type' | 'source' | 'course'>
): boolean {
  return (
    lead.lead_type === 'comm-gym' ||
    lead.source === 'comm-gym' ||
    lead.course === 'Communication Gym'
  )
}

export function isContestLead(
  lead: Pick<LeadSummary, 'lead_type' | 'source'>
): boolean {
  return lead.lead_type === 'contest' || lead.source === 'contest'
}

export function getLeadTypeLabel(
  lead: Pick<LeadSummary, 'lead_type' | 'source' | 'course'>
): 'Cmm Gym' | 'Contest' | 'Demo Booking' | 'Contact Query' {
  if (isCommGymLead(lead)) return 'Cmm Gym'
  if (isContestLead(lead)) return 'Contest'
  return lead.lead_type === 'demo-booking' ? 'Demo Booking' : 'Contact Query'
}

function applyLeadFilters<T extends { eq: Function; or: Function }>(
  query: T,
  {
    search = '',
    status = 'all',
    leadType = 'all',
  }: {
    search?: string
    status?: string
    leadType?: LeadTypeFilter
  }
): T {
  let nextQuery = query

  if (status && status !== 'all') {
    nextQuery = nextQuery.eq('status', status)
  }

  if (leadType === 'comm-gym') {
    nextQuery = nextQuery.or(COMM_GYM_LEAD_FILTER)
  } else if (leadType === 'contest') {
    nextQuery = nextQuery.or(CONTEST_LEAD_FILTER)
  } else if (leadType === 'demo-booking') {
    nextQuery = nextQuery
      .eq('lead_type', 'demo-booking')
      .or('source.is.null,source.neq.comm-gym')
      .or('source.is.null,source.neq.contest')
      .or('course.is.null,course.neq.Communication Gym')
  } else if (leadType === 'contact-enquiry') {
    nextQuery = nextQuery
      .eq('lead_type', 'contact-enquiry')
      .or('source.is.null,source.neq.comm-gym')
      .or('source.is.null,source.neq.contest')
      .or('course.is.null,course.neq.Communication Gym')
  }

  const trimmed = search.trim()
  if (trimmed) {
    const safePattern = trimmed.replace(/[%_,()]/g, '')
    if (safePattern) {
      nextQuery = nextQuery.or(
        `name.ilike.%${safePattern}%,phone.ilike.%${safePattern}%,email.ilike.%${safePattern}%,course.ilike.%${safePattern}%`
      )
    }
  }

  return nextQuery
}

export async function createLead(input: CreateLeadInput): Promise<ApiResponse<Lead>> {
  const fallbackRecord: Lead = {
    id: `lead-${Date.now()}`,
    created_at: new Date().toISOString(),
    lead_type: input.lead_type,
    name: input.name.trim(),
    email: input.email?.trim() || null,
    phone: input.phone?.trim() || null,
    course: input.course || 'General Coaching',
    time_slot: input.time_slot || null,
    goal: input.goal || null,
    message: input.message?.trim() || null,
    source: input.source || (input.lead_type === 'comm-gym' ? 'comm-gym' : 'website'),
    notes: input.notes || null,
    status: input.status || 'new',
  }

  const payload = {
    lead_type: fallbackRecord.lead_type,
    name: fallbackRecord.name,
    email: fallbackRecord.email,
    phone: fallbackRecord.phone,
    course: fallbackRecord.course,
    time_slot: fallbackRecord.time_slot,
    goal: fallbackRecord.goal,
    message: fallbackRecord.message,
    source: fallbackRecord.source,
    notes: fallbackRecord.notes,
    status: fallbackRecord.status,
  }

  return executeQuery(
    async () => {
      const { error } = await supabase.from('leads').insert(payload)

      // Backward-compatible fallback if live Supabase DB still has an older CHECK constraint on lead_type
      if (
        error &&
        (fallbackRecord.lead_type === 'comm-gym' || fallbackRecord.lead_type === 'contest') &&
        (error.code === '23514' || /lead_type/i.test(error.message || ''))
      ) {
        const compatRetry = await supabase.from('leads').insert({
          ...payload,
          lead_type: fallbackRecord.lead_type === 'contest' ? 'contact-enquiry' : 'demo-booking',
          source: fallbackRecord.lead_type === 'contest' ? 'contest' : 'comm-gym',
          course:
            payload.course ||
            (fallbackRecord.lead_type === 'contest' ? 'Speaking Contest' : 'Communication Gym'),
        })
        if (!compatRetry.error) {
          return { data: fallbackRecord, error: null }
        }
        return { data: null, error: compatRetry.error }
      }

      if (error) {
        return { data: null, error }
      }

      return { data: fallbackRecord, error: null }
    },
    fallbackRecord
  )
}

/**
 * Optimized paginated leads query: fetches ONLY columns rendered in the admin table
 * (excluding heavy description/message/notes fields until requested).
 */
export async function getLeadsPage({
  page = 1,
  pageSize = LEADS_PAGE_SIZE,
  search = '',
  status = 'all',
  leadType = 'all',
}: {
  page?: number
  pageSize?: number
  search?: string
  status?: string
  leadType?: LeadTypeFilter
} = {}): Promise<ApiResponse<LeadsPageResult>> {
  const safePage = Math.max(1, page)
  const from = (safePage - 1) * pageSize
  const to = from + pageSize - 1

  return executeQuery(async () => {
    const baseQuery = supabase
      .from('leads')
      .select(LEAD_SUMMARY_COLUMNS, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    const { data, count, error } = await applyLeadFilters(baseQuery, {
      search,
      status,
      leadType,
    })

    if (error) {
      return { data: null, error }
    }

    return {
      data: {
        items: (data || []) as LeadSummary[],
        totalCount: count ?? 0,
        page: safePage,
        pageSize,
      },
      error: null,
    }
  }, { items: [], totalCount: 0, page: safePage, pageSize })
}

/**
 * Fetches full description/details for a single lead on demand (when clicking View Description).
 */
export async function getLeadDetails(id: string): Promise<ApiResponse<Lead>> {
  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('leads')
      .select(LEAD_DETAIL_COLUMNS)
      .eq('id', id)
      .single()

    return { data: (data as Lead) || null, error }
  })
}

/**
 * Lightweight zero-row-payload count queries for Admin KPI cards.
 */
export async function getLeadStats(): Promise<ApiResponse<LeadStats>> {
  const emptyStats: LeadStats = {
    totalLeads: 0,
    totalBookings: 0,
    totalContacts: 0,
    totalCommGym: 0,
    totalContest: 0,
    newLeadsCount: 0,
    newBookingsCount: 0,
    newContactsCount: 0,
    newCommGymCount: 0,
    newContestCount: 0,
    contactedLeadsCount: 0,
    leadActionRate: 0,
  }

  return executeQuery(async () => {
    const [
      totalRes,
      contactsRes,
      commGymRes,
      contestRes,
      newRes,
      newContactsRes,
      newCommGymRes,
      newContestRes,
    ] = await Promise.all([
      supabase.from('leads').select('id', { count: 'exact', head: true }),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('lead_type', 'contact-enquiry')
        .or('source.is.null,source.neq.comm-gym')
        .or('source.is.null,source.neq.contest')
        .or('course.is.null,course.neq.Communication Gym'),
      supabase.from('leads').select('id', { count: 'exact', head: true }).or(COMM_GYM_LEAD_FILTER),
      supabase.from('leads').select('id', { count: 'exact', head: true }).or(CONTEST_LEAD_FILTER),
      supabase.from('leads').select('id', { count: 'exact', head: true }).eq('status', 'new'),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .eq('lead_type', 'contact-enquiry')
        .or('source.is.null,source.neq.comm-gym')
        .or('source.is.null,source.neq.contest')
        .or('course.is.null,course.neq.Communication Gym')
        .eq('status', 'new'),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .or(COMM_GYM_LEAD_FILTER)
        .eq('status', 'new'),
      supabase
        .from('leads')
        .select('id', { count: 'exact', head: true })
        .or(CONTEST_LEAD_FILTER)
        .eq('status', 'new'),
    ])

    const firstError =
      totalRes.error ||
      contactsRes.error ||
      commGymRes.error ||
      contestRes.error ||
      newRes.error ||
      newContactsRes.error ||
      newCommGymRes.error ||
      newContestRes.error
    if (firstError) {
      return { data: null, error: firstError }
    }

    const totalLeads = totalRes.count ?? 0
    const totalContacts = contactsRes.count ?? 0
    const totalCommGym = commGymRes.count ?? 0
    const totalContest = contestRes.count ?? 0
    const totalBookings = Math.max(0, totalLeads - totalContacts - totalCommGym - totalContest)
    const newLeadsCount = newRes.count ?? 0
    const newContactsCount = newContactsRes.count ?? 0
    const newCommGymCount = newCommGymRes.count ?? 0
    const newContestCount = newContestRes.count ?? 0
    const newBookingsCount = Math.max(
      0,
      newLeadsCount - newContactsCount - newCommGymCount - newContestCount
    )
    const contactedLeadsCount = Math.max(0, totalLeads - newLeadsCount)
    const leadActionRate = totalLeads > 0 ? Math.round((contactedLeadsCount / totalLeads) * 100) : 0

    return {
      data: {
        totalLeads,
        totalBookings,
        totalContacts,
        totalCommGym,
        totalContest,
        newLeadsCount,
        newBookingsCount,
        newContactsCount,
        newCommGymCount,
        newContestCount,
        contactedLeadsCount,
        leadActionRate,
      },
      error: null,
    }
  }, emptyStats)
}

/**
 * Full export query triggered only when admin explicitly exports CSV.
 */
export async function getAllLeadsForExport({
  search = '',
  status = 'all',
  leadType = 'all',
}: {
  search?: string
  status?: string
  leadType?: LeadTypeFilter
} = {}): Promise<ApiResponse<Lead[]>> {
  return executeQuery(async () => {
    const baseQuery = supabase
      .from('leads')
      .select(LEAD_DETAIL_COLUMNS)
      .order('created_at', { ascending: false })

    const { data, error } = await applyLeadFilters(baseQuery, {
      search,
      status,
      leadType,
    })
    return { data: (data as Lead[]) || [], error }
  }, [])
}

export async function updateLeadStatus(
  id: string,
  status: LeadStatus
): Promise<ApiResponse<boolean>> {
  if (status === 'new') {
    return {
      data: false,
      error: 'A lead cannot be reassigned back to New Lead once its status has changed.',
      success: false,
    }
  }

  return executeQuery(async () => {
    const { error } = await supabase
      .from('leads')
      .update({ status })
      .eq('id', id)

    return { data: !error, error }
  }, true)
}

export async function deleteLead(id: string): Promise<ApiResponse<boolean>> {
  return executeQuery(async () => {
    const { error } = await supabase
      .from('leads')
      .delete()
      .eq('id', id)

    return { data: !error, error }
  }, true)
}
