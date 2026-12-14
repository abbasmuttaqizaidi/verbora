import { supabase } from '../lib/supabase'
import { executeQuery } from './client'
import {
  ApiResponse,
  CreateSlotRuleInput,
  ExpandedBookingSlot,
  SlotException,
  SlotRepeatType,
  SlotRule,
  SlotScheduleData,
  UpdateSlotRuleInput,
} from '../types/database'

const SLOT_RULE_COLUMNS =
  'id,created_at,start_date,end_date,start_time,end_time,repeat_type,weekdays,label,is_active'
const SLOT_EXCEPTION_COLUMNS = 'id,created_at,rule_id,exception_date'

const LOCAL_RULES_KEY = 'verbora_slot_rules_fallback_v1'
const LOCAL_EXCEPTIONS_KEY = 'verbora_slot_exceptions_fallback_v1'

let inMemoryRules: SlotRule[] = []
let inMemoryExceptions: SlotException[] = []
let lastSlotsDbError: string | null = null

export function getSlotsDbError(): string | null {
  return lastSlotsDbError
}

function sortRules(items: SlotRule[]): SlotRule[] {
  return [...items].sort((a, b) => {
    const startCmp = a.start_time.localeCompare(b.start_time)
    if (startCmp !== 0) return startCmp
    const endCmp = a.end_time.localeCompare(b.end_time)
    if (endCmp !== 0) return endCmp
    return a.start_date.localeCompare(b.start_date)
  })
}

function sortExceptions(items: SlotException[]): SlotException[] {
  return [...items].sort((a, b) => a.exception_date.localeCompare(b.exception_date))
}

export function mapSlotRuleRow(row: any): SlotRule {
  const repeatTypeRaw = String(row?.repeat_type || 'once').trim()
  const repeat_type: SlotRepeatType =
    repeatTypeRaw === 'daily' ||
    repeatTypeRaw === 'weekdays' ||
    repeatTypeRaw === 'weekends' ||
    repeatTypeRaw === 'custom'
      ? repeatTypeRaw
      : 'once'

  const rawWeekdays = Array.isArray(row?.weekdays) ? row.weekdays : []
  const weekdays = rawWeekdays
    .map((d: any) => Number(d))
    .filter((d: number) => Number.isInteger(d) && d >= 0 && d <= 6)

  const start_date = String(row?.start_date || '').trim()
  const rawEnd = row?.end_date === null || row?.end_date === undefined ? '' : String(row.end_date).trim()
  const end_date = repeat_type === 'once' ? start_date : rawEnd || null

  return {
    id: String(row?.id || `rule-${Date.now()}`),
    created_at: String(row?.created_at || new Date().toISOString()),
    start_date,
    end_date,
    start_time: String(row?.start_time || '').trim().slice(0, 5),
    end_time: String(row?.end_time || '').trim().slice(0, 5),
    repeat_type,
    weekdays,
    label: typeof row?.label === 'string' ? row.label.trim() : '',
    is_active: row?.is_active !== false,
  }
}

export function mapSlotExceptionRow(row: any): SlotException {
  return {
    id: String(row?.id || `exc-${Date.now()}`),
    created_at: String(row?.created_at || new Date().toISOString()),
    rule_id: String(row?.rule_id || '').trim(),
    exception_date: String(row?.exception_date || '').trim(),
  }
}

function readLocalSchedule(): SlotScheduleData {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const rawRules = window.localStorage.getItem(LOCAL_RULES_KEY)
      const rawExceptions = window.localStorage.getItem(LOCAL_EXCEPTIONS_KEY)
      if (rawRules) {
        const parsedRules = JSON.parse(rawRules)
        if (Array.isArray(parsedRules)) {
          inMemoryRules = sortRules(
            parsedRules.map(mapSlotRuleRow).filter(r => Boolean(r.start_date && r.start_time && r.end_time))
          )
        }
      }
      if (rawExceptions) {
        const parsedExceptions = JSON.parse(rawExceptions)
        if (Array.isArray(parsedExceptions)) {
          inMemoryExceptions = sortExceptions(
            parsedExceptions.map(mapSlotExceptionRow).filter(e => Boolean(e.rule_id && e.exception_date))
          )
        }
      }
    }
  } catch {
    // Ignore storage errors
  }
  return { rules: inMemoryRules, exceptions: inMemoryExceptions }
}

function writeLocalRules(items: SlotRule[]): void {
  const sorted = sortRules(items)
  inMemoryRules = sorted
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_RULES_KEY, JSON.stringify(sorted))
    }
  } catch {
    // Ignore storage quota restrictions
  }
}

function writeLocalExceptions(items: SlotException[]): void {
  const sorted = sortExceptions(items)
  inMemoryExceptions = sorted
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_EXCEPTIONS_KEY, JSON.stringify(sorted))
    }
  } catch {
    // Ignore storage quota restrictions
  }
}

export function parseLocalIsoDate(iso: string): Date | null {
  const parts = iso.split('-').map(Number)
  if (parts.length !== 3 || parts.some(n => Number.isNaN(n))) return null
  const [y, m, d] = parts
  return new Date(y, m - 1, d)
}

export function toLocalIsoDate(date: Date): string {
  const y = date.getFullYear()
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function getTodayIsoDate(): string {
  return toLocalIsoDate(new Date())
}

function getCurrentTimeHHMM(): string {
  const now = new Date()
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}

export function addDaysToIso(iso: string, days: number): string {
  const parsed = parseLocalIsoDate(iso)
  if (!parsed) return iso
  parsed.setDate(parsed.getDate() + days)
  return toLocalIsoDate(parsed)
}

export function getEndOfMonthIso(iso: string): string {
  const parsed = parseLocalIsoDate(iso)
  if (!parsed) return iso
  return toLocalIsoDate(new Date(parsed.getFullYear(), parsed.getMonth() + 1, 0))
}

export function isSlotRuleExpired(rule: Pick<SlotRule, 'start_date' | 'end_date' | 'end_time' | 'repeat_type'>): boolean {
  const effectiveEnd = rule.repeat_type === 'once' ? rule.start_date : rule.end_date
  if (!effectiveEnd) return false // Ongoing rule never expires
  const today = getTodayIsoDate()
  if (effectiveEnd < today) return true
  if (effectiveEnd > today) return false
  return Boolean(rule.end_time && rule.end_time <= getCurrentTimeHHMM())
}

export function formatSlotDate(isoDate: string): string {
  const parsed = parseLocalIsoDate(isoDate)
  if (!parsed) return isoDate
  return parsed.toLocaleDateString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatShortDate(isoDate: string): string {
  const parsed = parseLocalIsoDate(isoDate)
  if (!parsed) return isoDate
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  })
}

export function formatSlotTime(time24: string): string {
  if (!time24 || !time24.includes(':')) return time24
  const [hStr, mStr] = time24.split(':')
  const h = Number(hStr)
  const m = Number(mStr)
  if (Number.isNaN(h) || Number.isNaN(m)) return time24
  const period = h >= 12 ? 'PM' : 'AM'
  const hour12 = h % 12 === 0 ? 12 : h % 12
  return `${hour12}:${String(m).padStart(2, '0')} ${period}`
}

export function formatSlotTimeRange(startTime: string, endTime: string): string {
  return `${formatSlotTime(startTime)} – ${formatSlotTime(endTime)}`
}

export function formatSlotOptionLabel(slot: {
  slot_date: string
  start_time: string
  end_time: string
  label?: string | null
}): string {
  const base = `${formatSlotDate(slot.slot_date)} · ${formatSlotTimeRange(slot.start_time, slot.end_time)}`
  const cleanLabel = (slot.label || '').trim()
  return cleanLabel ? `${base} (${cleanLabel})` : base
}

const SHORT_DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function formatRuleRecurrence(rule: Pick<SlotRule, 'repeat_type' | 'weekdays'>): string {
  switch (rule.repeat_type) {
    case 'daily':
      return 'Every Day'
    case 'weekdays':
      return 'Weekdays (Mon–Fri)'
    case 'weekends':
      return 'Weekends (Sat–Sun)'
    case 'custom': {
      const sorted = [...new Set(rule.weekdays)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
      return sorted.length > 0 ? sorted.map(d => SHORT_DAY_NAMES[d] || '').filter(Boolean).join(', ') : 'Custom'
    }
    default:
      return 'Single Date'
  }
}

function buildExceptionKeySet(exceptions: SlotException[]): Set<string> {
  return new Set(exceptions.map(e => `${e.rule_id}:${e.exception_date}`))
}

export function doesRuleMatchDate(
  rule: SlotRule,
  isoDate: string,
  exceptionKeys: Set<string>,
  todayIso: string,
  nowHHMM: string
): boolean {
  if (!rule.is_active || !rule.start_date || !isoDate) return false
  if (isoDate < todayIso) return false
  if (isoDate < rule.start_date) return false

  const effectiveEnd = rule.repeat_type === 'once' ? rule.start_date : rule.end_date
  if (effectiveEnd && isoDate > effectiveEnd) return false

  if (isoDate === todayIso && rule.end_time <= nowHHMM) return false
  if (exceptionKeys.has(`${rule.id}:${isoDate}`)) return false

  if (rule.repeat_type === 'once') return isoDate === rule.start_date
  if (rule.repeat_type === 'daily') return true

  const parsed = parseLocalIsoDate(isoDate)
  if (!parsed) return false
  const dow = parsed.getDay()

  if (rule.repeat_type === 'weekdays') return dow >= 1 && dow <= 5
  if (rule.repeat_type === 'weekends') return dow === 0 || dow === 6
  if (rule.repeat_type === 'custom') return rule.weekdays.includes(dow)
  return false
}

export function getSlotsForDate(
  schedule: SlotScheduleData,
  isoDate: string
): ExpandedBookingSlot[] {
  if (!isoDate || !schedule.rules.length) return []
  const todayIso = getTodayIsoDate()
  const nowHHMM = getCurrentTimeHHMM()
  const exceptionKeys = buildExceptionKeySet(schedule.exceptions)

  const matched: ExpandedBookingSlot[] = []
  const seenRanges = new Set<string>()

  for (const rule of sortRules(schedule.rules)) {
    if (!doesRuleMatchDate(rule, isoDate, exceptionKeys, todayIso, nowHHMM)) continue
    const rangeKey = `${rule.start_time}-${rule.end_time}`
    if (seenRanges.has(rangeKey)) continue
    seenRanges.add(rangeKey)
    matched.push({
      key: `${rule.id}:${isoDate}`,
      rule_id: rule.id,
      slot_date: isoDate,
      start_time: rule.start_time,
      end_time: rule.end_time,
      label: rule.label,
    })
  }

  return matched
}

export function getUpcomingAvailableDates(
  schedule: SlotScheduleData,
  limit = 5,
  horizonDays = 366
): string[] {
  const activeRules = schedule.rules.filter(r => r.is_active && !isSlotRuleExpired(r))
  if (activeRules.length === 0) return []

  const todayIso = getTodayIsoDate()
  const nowHHMM = getCurrentTimeHHMM()
  const exceptionKeys = buildExceptionKeySet(schedule.exceptions)
  const result: string[] = []

  const cursor = parseLocalIsoDate(todayIso)
  if (!cursor) return []

  for (let i = 0; i < horizonDays && result.length < limit; i += 1) {
    const iso = toLocalIsoDate(cursor)
    if (activeRules.some(r => doesRuleMatchDate(r, iso, exceptionKeys, todayIso, nowHHMM))) {
      result.push(iso)
    }
    cursor.setDate(cursor.getDate() + 1)
  }

  return result
}

export function getBookableDateBounds(schedule: SlotScheduleData): {
  hasAnySlots: boolean
  minDate: string
  maxDate: string
} {
  const todayIso = getTodayIsoDate()
  const activeRules = schedule.rules.filter(r => r.is_active && !isSlotRuleExpired(r))
  if (activeRules.length === 0) {
    return { hasAnySlots: false, minDate: todayIso, maxDate: todayIso }
  }

  const upcomingDates = getUpcomingAvailableDates(schedule, 1, 366)
  if (upcomingDates.length === 0) {
    return { hasAnySlots: false, minDate: todayIso, maxDate: todayIso }
  }

  const minDate = upcomingDates[0]
  let maxDate = minDate

  for (const r of activeRules) {
    const end =
      r.repeat_type === 'once'
        ? r.start_date
        : r.end_date || addDaysToIso(todayIso, 365)
    if (end > maxDate) maxDate = end
  }

  return { hasAnySlots: true, minDate, maxDate }
}

export async function getSlotSchedule(): Promise<ApiResponse<SlotScheduleData>> {
  return executeQuery(async () => {
    const [rulesRes, excRes] = await Promise.all([
      supabase
        .from('slot_rules')
        .select(SLOT_RULE_COLUMNS)
        .order('start_time', { ascending: true })
        .order('start_date', { ascending: true }),
      supabase
        .from('slot_exceptions')
        .select(SLOT_EXCEPTION_COLUMNS)
        .order('exception_date', { ascending: true }),
    ])

    const firstError = rulesRes.error || excRes.error
    if (firstError) {
      lastSlotsDbError =
        firstError.message || 'Unable to reach public.slot_rules table in Supabase.'
      return { data: readLocalSchedule(), error: null }
    }

    lastSlotsDbError = null
    const rules = sortRules(
      Array.isArray(rulesRes.data)
        ? rulesRes.data.map(mapSlotRuleRow).filter(r => Boolean(r.start_date && r.start_time && r.end_time))
        : []
    )
    const exceptions = sortExceptions(
      Array.isArray(excRes.data)
        ? excRes.data.map(mapSlotExceptionRow).filter(e => Boolean(e.rule_id && e.exception_date))
        : []
    )

    inMemoryRules = rules
    inMemoryExceptions = exceptions
    return { data: { rules, exceptions }, error: null }
  }, readLocalSchedule())
}

export async function getActiveSlotSchedule(): Promise<ApiResponse<SlotScheduleData>> {
  const res = await getSlotSchedule()
  const raw = res.data || { rules: [], exceptions: [] }
  return {
    data: {
      rules: raw.rules.filter(r => r.is_active && !isSlotRuleExpired(r)),
      exceptions: raw.exceptions,
    },
    error: res.error,
    success: res.success,
  }
}

function isMissingTableError(err: any): boolean {
  const code = String(err?.code || '')
  const msg = String(err?.message || '').toLowerCase()
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  )
}

function getRuleWeekdaySet(
  rule: Pick<SlotRule, 'start_date' | 'repeat_type' | 'weekdays'>
): Set<number> {
  if (rule.repeat_type === 'once') {
    const d = parseLocalIsoDate(rule.start_date)
    return d ? new Set([d.getDay()]) : new Set()
  }
  if (rule.repeat_type === 'daily') return new Set([0, 1, 2, 3, 4, 5, 6])
  if (rule.repeat_type === 'weekdays') return new Set([1, 2, 3, 4, 5])
  if (rule.repeat_type === 'weekends') return new Set([0, 6])
  return new Set(rule.weekdays)
}

export interface SlotRuleConflict {
  rule: SlotRule
  type: 'duplicate' | 'overlap'
  message: string
}

export function findConflictingSlotRule(
  candidate: Pick<
    SlotRule,
    'start_date' | 'end_date' | 'start_time' | 'end_time' | 'repeat_type' | 'weekdays'
  >,
  existingRules: SlotRule[],
  excludeRuleId?: string
): SlotRuleConflict | null {
  if (!candidate.start_date || !candidate.start_time || !candidate.end_time) return null

  const candEnd = candidate.repeat_type === 'once' ? candidate.start_date : candidate.end_date || null
  const candDays = getRuleWeekdaySet(candidate)
  if (candDays.size === 0) return null

  for (const existing of existingRules) {
    if (excludeRuleId && existing.id === excludeRuleId) continue
    if (isSlotRuleExpired(existing)) continue

    const isExactDefinition =
      existing.start_date === candidate.start_date &&
      (existing.end_date || null) === (candEnd || null) &&
      existing.start_time === candidate.start_time &&
      existing.end_time === candidate.end_time &&
      existing.repeat_type === candidate.repeat_type &&
      [...existing.weekdays].sort().join(',') === [...candidate.weekdays].sort().join(',')

    if (!existing.is_active && !isExactDefinition) continue

    // 1. Time overlap check
    const timesOverlap =
      candidate.start_time < existing.end_time && existing.start_time < candidate.end_time
    if (!timesOverlap) continue

    // 2. Date range overlap check
    const exEnd = existing.repeat_type === 'once' ? existing.start_date : existing.end_date || null
    const overlapStart =
      candidate.start_date > existing.start_date ? candidate.start_date : existing.start_date
    const overlapEnd =
      candEnd && exEnd ? (candEnd < exEnd ? candEnd : exEnd) : candEnd || exEnd

    if (overlapEnd && overlapStart > overlapEnd) continue

    // 3. Common day-of-week check inside [overlapStart, overlapEnd]
    const exDays = getRuleWeekdaySet(existing)
    const commonDays = new Set([...candDays].filter(d => exDays.has(d)))
    if (commonDays.size === 0) continue

    if (overlapEnd) {
      let hasMatchingDay = false
      const cursor = parseLocalIsoDate(overlapStart)
      const endDate = parseLocalIsoDate(overlapEnd)
      if (cursor && endDate) {
        for (let i = 0; i < 7 && cursor <= endDate; i += 1) {
          if (commonDays.has(cursor.getDay())) {
            hasMatchingDay = true
            break
          }
          cursor.setDate(cursor.getDate() + 1)
        }
      }
      if (!hasMatchingDay) continue
    }

    const isExactSameTime =
      candidate.start_time === existing.start_time && candidate.end_time === existing.end_time
    const existingRange = formatSlotTimeRange(existing.start_time, existing.end_time)
    const existingLabel = existing.label ? ` ("${existing.label}")` : ''

    return {
      rule: existing,
      type: isExactSameTime ? 'duplicate' : 'overlap',
      message: isExactSameTime
        ? `A slot for ${existingRange}${existingLabel} already covers these days. Please edit the existing slot instead.`
        : `This timing overlaps with an existing slot (${existingRange}${existingLabel}) on the same days.`,
    }
  }

  return null
}

export async function createSlotRule(
  input: CreateSlotRuleInput
): Promise<ApiResponse<SlotRule>> {
  const start_date = (input.start_date || '').trim()
  const start_time = (input.start_time || '').trim().slice(0, 5)
  const end_time = (input.end_time || '').trim().slice(0, 5)
  const repeat_type: SlotRepeatType = input.repeat_type || 'once'
  const end_date =
    repeat_type === 'once'
      ? start_date
      : input.end_date
        ? input.end_date.trim()
        : null
  const weekdays =
    repeat_type === 'custom'
      ? [...new Set((input.weekdays || []).filter(d => d >= 0 && d <= 6))].sort()
      : []
  const label = (input.label || '').trim()

  if (!start_date) {
    return { data: null, error: 'Please select a start date.', success: false }
  }
  if (!start_time || !end_time) {
    return { data: null, error: 'Please select both From Time and To Time.', success: false }
  }
  if (end_time <= start_time) {
    return { data: null, error: '"To Time" must be later than "From Time".', success: false }
  }
  if (repeat_type !== 'once' && end_date && end_date < start_date) {
    return { data: null, error: 'End date must be on or after start date.', success: false }
  }
  if (repeat_type === 'custom' && weekdays.length === 0) {
    return { data: null, error: 'Please select at least one day of the week.', success: false }
  }

  const candidate: SlotRule = {
    id: `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
    start_date,
    end_date,
    start_time,
    end_time,
    repeat_type,
    weekdays,
    label,
    is_active: input.is_active !== false,
  }

  const conflict = findConflictingSlotRule(candidate, inMemoryRules)
  if (conflict) {
    return { data: null, error: conflict.message, success: false }
  }

  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('slot_rules')
      .insert({
        id: candidate.id,
        start_date: candidate.start_date,
        end_date: candidate.end_date,
        start_time: candidate.start_time,
        end_time: candidate.end_time,
        repeat_type: candidate.repeat_type,
        weekdays: candidate.weekdays,
        label: candidate.label,
        is_active: candidate.is_active,
      })
      .select(SLOT_RULE_COLUMNS)
      .single()

    if (error) {
      if (error.code === '23505') {
        return { data: null, error: { message: 'This exact time slot already exists.' } }
      }
      if (!isMissingTableError(error)) {
        return { data: null, error }
      }
      lastSlotsDbError =
        error.message || 'Unable to save to public.slot_rules table in Supabase.'
      writeLocalRules([...readLocalSchedule().rules, candidate])
      return { data: candidate, error: null }
    }

    lastSlotsDbError = null
    const mapped = data ? mapSlotRuleRow(data) : candidate
    inMemoryRules = sortRules([...inMemoryRules, mapped])
    return { data: mapped, error: null }
  }, candidate)
}

export async function updateSlotRule(
  id: string,
  patch: UpdateSlotRuleInput
): Promise<ApiResponse<SlotRule>> {
  const existingLocal = readLocalSchedule().rules.find(r => r.id === id) || inMemoryRules.find(r => r.id === id)
  const payload: Record<string, any> = {}
  if (patch.start_date !== undefined) payload.start_date = patch.start_date.trim()
  if (patch.end_date !== undefined) payload.end_date = patch.end_date ? patch.end_date.trim() : null
  if (patch.start_time !== undefined) payload.start_time = patch.start_time.trim().slice(0, 5)
  if (patch.end_time !== undefined) payload.end_time = patch.end_time.trim().slice(0, 5)
  if (patch.repeat_type !== undefined) payload.repeat_type = patch.repeat_type
  if (patch.weekdays !== undefined) {
    payload.weekdays = [...new Set(patch.weekdays.filter(d => d >= 0 && d <= 6))].sort()
  }
  if (patch.label !== undefined) payload.label = (patch.label || '').trim()
  if (patch.is_active !== undefined) payload.is_active = Boolean(patch.is_active)

  const optimistic: SlotRule = {
    ...(existingLocal || {
      id,
      created_at: new Date().toISOString(),
      start_date: '',
      end_date: null,
      start_time: '',
      end_time: '',
      repeat_type: 'once',
      weekdays: [],
      label: '',
      is_active: true,
    }),
    ...payload,
  }

  if (optimistic.repeat_type === 'once') {
    optimistic.end_date = optimistic.start_date
    optimistic.weekdays = []
    if (patch.repeat_type !== undefined || patch.start_date !== undefined) {
      payload.end_date = optimistic.start_date
      payload.weekdays = []
    }
  }

  const isScheduleEdit =
    patch.start_date !== undefined ||
    patch.end_date !== undefined ||
    patch.start_time !== undefined ||
    patch.end_time !== undefined ||
    patch.repeat_type !== undefined ||
    patch.weekdays !== undefined

  if (isScheduleEdit) {
    if (!optimistic.start_date) {
      return { data: null, error: 'Please select a start date.', success: false }
    }
    if (!optimistic.start_time || !optimistic.end_time || optimistic.end_time <= optimistic.start_time) {
      return { data: null, error: '"To Time" must be later than "From Time".', success: false }
    }
    if (optimistic.repeat_type !== 'once' && optimistic.end_date && optimistic.end_date < optimistic.start_date) {
      return { data: null, error: 'End date must be on or after start date.', success: false }
    }
    if (optimistic.repeat_type === 'custom' && optimistic.weekdays.length === 0) {
      return { data: null, error: 'Please select at least one day of the week.', success: false }
    }

    const conflict = findConflictingSlotRule(optimistic, inMemoryRules, id)
    if (conflict) {
      return { data: null, error: conflict.message, success: false }
    }
  }

  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('slot_rules')
      .update(payload)
      .eq('id', id)
      .select(SLOT_RULE_COLUMNS)
      .single()

    if (error) {
      if (error.code === '23505') {
        return { data: null, error: { message: 'This exact time slot already exists.' } }
      }
      if (!isMissingTableError(error)) {
        return { data: null, error }
      }
      lastSlotsDbError =
        error.message || 'Unable to update public.slot_rules table in Supabase.'
      writeLocalRules(readLocalSchedule().rules.map(r => (r.id === id ? optimistic : r)))
      return { data: optimistic, error: null }
    }

    lastSlotsDbError = null
    const mapped = data ? mapSlotRuleRow(data) : optimistic
    inMemoryRules = sortRules(inMemoryRules.map(r => (r.id === id ? mapped : r)))
    return { data: mapped, error: null }
  }, optimistic)
}

export async function deleteSlotRule(id: string): Promise<ApiResponse<boolean>> {
  inMemoryRules = inMemoryRules.filter(r => r.id !== id)
  inMemoryExceptions = inMemoryExceptions.filter(e => e.rule_id !== id)
  const local = readLocalSchedule()
  writeLocalRules(local.rules.filter(r => r.id !== id))
  writeLocalExceptions(local.exceptions.filter(e => e.rule_id !== id))

  return executeQuery(async () => {
    const { error } = await supabase
      .from('slot_rules')
      .delete()
      .eq('id', id)

    if (error) {
      lastSlotsDbError =
        error.message || 'Unable to delete from public.slot_rules table in Supabase.'
      return { data: true, error: null }
    }

    lastSlotsDbError = null
    return { data: true, error: null }
  }, true)
}

export async function addSlotException(
  ruleId: string,
  exceptionDate: string
): Promise<ApiResponse<SlotException>> {
  const cleanDate = exceptionDate.trim()
  if (!cleanDate) {
    return { data: null, error: 'Please select a date to block.', success: false }
  }

  const newExc: SlotException = {
    id: `exc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
    rule_id: ruleId,
    exception_date: cleanDate,
  }

  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('slot_exceptions')
      .insert({
        id: newExc.id,
        rule_id: newExc.rule_id,
        exception_date: newExc.exception_date,
      })
      .select(SLOT_EXCEPTION_COLUMNS)
      .single()

    if (error) {
      lastSlotsDbError =
        error.message || 'Unable to save to public.slot_exceptions table in Supabase.'
      const existing = readLocalSchedule().exceptions
      if (!existing.some(e => e.rule_id === ruleId && e.exception_date === cleanDate)) {
        writeLocalExceptions([...existing, newExc])
      }
      return { data: newExc, error: null }
    }

    lastSlotsDbError = null
    const mapped = data ? mapSlotExceptionRow(data) : newExc
    inMemoryExceptions = sortExceptions([...inMemoryExceptions, mapped])
    return { data: mapped, error: null }
  }, newExc)
}

export async function removeSlotException(id: string): Promise<ApiResponse<boolean>> {
  inMemoryExceptions = inMemoryExceptions.filter(e => e.id !== id)
  writeLocalExceptions(readLocalSchedule().exceptions.filter(e => e.id !== id))

  return executeQuery(async () => {
    const { error } = await supabase
      .from('slot_exceptions')
      .delete()
      .eq('id', id)

    if (error) {
      lastSlotsDbError =
        error.message || 'Unable to delete from public.slot_exceptions table in Supabase.'
      return { data: true, error: null }
    }

    lastSlotsDbError = null
    return { data: true, error: null }
  }, true)
}
