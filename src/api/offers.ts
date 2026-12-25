import { supabase } from '../lib/supabase'
import { executeQuery } from './client'
import { AdminOfferMode, ApiResponse, OffersConfig, UpdateOffersConfigInput } from '../types/database'

export const DEFAULT_OFFERS_CONFIG: OffersConfig = {
  id: 'active-offers',
  is_active: true,
  offer_mode: 'auto',
  global_discount_percent: 20,
  selected_course_ids: [],
  single_course_id: 'spoken-english',
  custom_headline: '',
  comm_gym_offer_active: false,
  comm_gym_discount_percent: 0,
  comm_gym_monthly_price: 1999,
  comm_gym_original_price: 0,
  comm_gym_badge_text: 'Founding Offer',
  comm_gym_title: 'Communication Gym Membership',
  comm_gym_subtitle:
    'Role-plays, debates & live feedback 3 days/week in small 8-member cohorts.',
}

const OFFERS_COLUMNS =
  'id,updated_at,is_active,offer_mode,global_discount_percent,selected_course_ids,single_course_id,custom_headline,comm_gym_offer_active,comm_gym_discount_percent,comm_gym_monthly_price,comm_gym_original_price,comm_gym_badge_text,comm_gym_title,comm_gym_subtitle'

const LOCAL_FALLBACK_KEY = 'verbora_offers_config_fallback_v1'

let inMemoryOffersConfig: OffersConfig = { ...DEFAULT_OFFERS_CONFIG }
let lastOffersDbError: string | null = null

export function getOffersDbError(): string | null {
  return lastOffersDbError
}

function normalizeOfferMode(raw: unknown): AdminOfferMode {
  if (
    raw === 'all-courses' ||
    raw === 'selected-courses' ||
    raw === 'single-course' ||
    raw === 'comm-gym'
  ) {
    return raw
  }
  return 'auto'
}

function parseStringArray(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw.map(v => String(v).trim()).filter(Boolean)
  }
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) {
        return parsed.map(v => String(v).trim()).filter(Boolean)
      }
    } catch {
      return []
    }
  }
  return []
}

export function mapOffersRow(row: any): OffersConfig {
  if (!row || typeof row !== 'object') {
    return { ...DEFAULT_OFFERS_CONFIG }
  }
  return {
    id: String(row.id || 'active-offers'),
    updated_at: row.updated_at,
    is_active: row.is_active !== false,
    offer_mode: normalizeOfferMode(row.offer_mode),
    global_discount_percent: Math.min(
      100,
      Math.max(0, Number(row.global_discount_percent ?? DEFAULT_OFFERS_CONFIG.global_discount_percent) || 0)
    ),
    selected_course_ids: parseStringArray(row.selected_course_ids),
    single_course_id:
      typeof row.single_course_id === 'string' && row.single_course_id.trim()
        ? row.single_course_id.trim()
        : DEFAULT_OFFERS_CONFIG.single_course_id,
    custom_headline: typeof row.custom_headline === 'string' ? row.custom_headline : '',
    comm_gym_offer_active: Boolean(row.comm_gym_offer_active),
    comm_gym_discount_percent: Math.min(
      100,
      Math.max(0, Number(row.comm_gym_discount_percent ?? 0) || 0)
    ),
    comm_gym_monthly_price: Math.max(
      0,
      Number(row.comm_gym_monthly_price ?? DEFAULT_OFFERS_CONFIG.comm_gym_monthly_price) || 1999
    ),
    comm_gym_original_price: Math.max(0, Number(row.comm_gym_original_price ?? 0) || 0),
    comm_gym_badge_text:
      typeof row.comm_gym_badge_text === 'string' && row.comm_gym_badge_text.trim()
        ? row.comm_gym_badge_text.trim()
        : DEFAULT_OFFERS_CONFIG.comm_gym_badge_text,
    comm_gym_title:
      typeof row.comm_gym_title === 'string' && row.comm_gym_title.trim()
        ? row.comm_gym_title.trim()
        : DEFAULT_OFFERS_CONFIG.comm_gym_title,
    comm_gym_subtitle:
      typeof row.comm_gym_subtitle === 'string' && row.comm_gym_subtitle.trim()
        ? row.comm_gym_subtitle.trim()
        : DEFAULT_OFFERS_CONFIG.comm_gym_subtitle,
  }
}

function readLocalFallback(): OffersConfig {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return inMemoryOffersConfig
    }
    const raw = window.localStorage.getItem(LOCAL_FALLBACK_KEY)
    if (!raw) return inMemoryOffersConfig
    const parsed = JSON.parse(raw)
    if (parsed && typeof parsed === 'object') {
      inMemoryOffersConfig = mapOffersRow(parsed)
      return inMemoryOffersConfig
    }
  } catch {
    // Ignore storage errors
  }
  return inMemoryOffersConfig
}

function writeLocalFallback(config: OffersConfig): void {
  inMemoryOffersConfig = config
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(config))
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export async function getOffersConfig(): Promise<ApiResponse<OffersConfig>> {
  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('offers_config')
      .select(OFFERS_COLUMNS)
      .eq('id', 'active-offers')
      .maybeSingle()

    if (error) {
      lastOffersDbError =
        error.message || 'Unable to reach public.offers_config table in Supabase.'
      return { data: readLocalFallback(), error: null }
    }

    lastOffersDbError = null
    const mapped = data ? mapOffersRow(data) : readLocalFallback()
    inMemoryOffersConfig = mapped
    return { data: mapped, error: null }
  }, readLocalFallback())
}

export async function saveOffersConfig(
  input: UpdateOffersConfigInput
): Promise<ApiResponse<OffersConfig>> {
  const current = readLocalFallback()
  const next: OffersConfig = mapOffersRow({
    ...current,
    ...input,
    id: 'active-offers',
    updated_at: new Date().toISOString(),
  })

  writeLocalFallback(next)

  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('offers_config')
      .upsert(
        {
          id: 'active-offers',
          updated_at: next.updated_at,
          is_active: next.is_active,
          offer_mode: next.offer_mode,
          global_discount_percent: next.global_discount_percent,
          selected_course_ids: next.selected_course_ids,
          single_course_id: next.single_course_id,
          custom_headline: next.custom_headline,
          comm_gym_offer_active: next.comm_gym_offer_active,
          comm_gym_discount_percent: next.comm_gym_discount_percent,
          comm_gym_monthly_price: next.comm_gym_monthly_price,
          comm_gym_original_price: next.comm_gym_original_price,
          comm_gym_badge_text: next.comm_gym_badge_text,
          comm_gym_title: next.comm_gym_title,
          comm_gym_subtitle: next.comm_gym_subtitle,
        },
        { onConflict: 'id' }
      )
      .select(OFFERS_COLUMNS)
      .single()

    if (error) {
      lastOffersDbError =
        error.message || 'Unable to save to public.offers_config table in Supabase.'
      return { data: next, error: null }
    }

    lastOffersDbError = null
    const mapped = data ? mapOffersRow(data) : next
    writeLocalFallback(mapped)
    return { data: mapped, error: null }
  }, next)
}
