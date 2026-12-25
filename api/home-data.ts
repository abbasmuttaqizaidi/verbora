export const config = {
  runtime: 'nodejs',
}

const SUPABASE_URL =
  process.env.VITE_SUPABASE_URL || 'https://akutnisipdhjrrwnupeb.supabase.co'
const SUPABASE_ANON_KEY =
  process.env.VITE_SUPABASE_ANON_KEY || 'sb_publishable_nIVc7DMCydkRh3jDWP0OPA_tMfbK1Zj'

const COURSE_COLUMNS =
  'id,title,tagline,short,summary,cover,banner,video,video_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
const COURSE_NO_BANNER_COLUMNS =
  'id,title,tagline,short,summary,cover,video,video_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
const COURSE_NO_VIDEO_COLUMNS =
  'id,title,tagline,short,summary,cover,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
const LEGACY_COURSE_COLUMNS =
  'id,title,tagline,short,summary,fee_amount,discount_percent,display_order,created_at,updated_at'
const TESTIMONIAL_COLUMNS =
  'id,name,role,image,video,text,badge,is_active,is_spotlight,display_order,created_at'
const TRAINER_FULL_COLUMNS =
  'id,hero_kicker,name,role_title,quote,bio,photo_url,photo_size_bytes,credential_label,experience_label,learners_label,rating_label,story_heading,story_body,stats,updated_at'
const TRAINER_CORE_COLUMNS =
  'id,name,role_title,quote,bio,photo_url,photo_size_bytes,credential_label,experience_label,learners_label,rating_label,story_heading,story_body,updated_at'
const CONTEST_LEGACY_COLUMNS =
  'id,is_active,badge_text,hero_pill_text,title,subtitle,description,deadline_label,entry_fee_label,prizes,steps,rules,updated_at'
const CONTEST_COLUMNS = `${CONTEST_LEGACY_COLUMNS},topic,gmeet_url,start_date,end_date,show_prizes,show_steps`
const STUDENT_RATING_COLUMNS =
  'id,created_at,image_url,image_size_bytes,label,display_order'
const SLOT_RULE_COLUMNS =
  'id,created_at,start_date,end_date,start_time,end_time,repeat_type,weekdays,label,is_active'
const SLOT_EXCEPTION_COLUMNS = 'id,created_at,rule_id,exception_date'
const OFFERS_COLUMNS =
  'id,updated_at,is_active,offer_mode,global_discount_percent,selected_course_ids,single_course_id,custom_headline,comm_gym_offer_active,comm_gym_discount_percent,comm_gym_monthly_price,comm_gym_original_price,comm_gym_badge_text,comm_gym_title,comm_gym_subtitle'

async function fetchSupabaseTable(pathAndQuery: string) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/${pathAndQuery}`, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      Accept: 'application/json',
    },
  })

  if (!response.ok) {
    const text = await response.text().catch(() => '')
    const error: any = new Error(`Supabase REST ${response.status}: ${text}`)
    error.status = response.status
    error.body = text
    throw error
  }

  return response.json()
}

async function fetchVisibleCourses() {
  try {
    return await fetchSupabaseTable(
      `courses?select=${COURSE_COLUMNS}&is_visible=eq.true&order=display_order.asc`
    )
  } catch (err: any) {
    const body = String(err?.body || '').toLowerCase()
    if (err?.status === 400 && (body.includes('banner') || body.includes('banner_size_bytes'))) {
      try {
        return await fetchSupabaseTable(
          `courses?select=${COURSE_NO_BANNER_COLUMNS}&is_visible=eq.true&order=display_order.asc`
        )
      } catch (nestedErr: any) {
        const nestedBody = String(nestedErr?.body || '').toLowerCase()
        if (nestedErr?.status === 400 && (nestedBody.includes('video') || nestedBody.includes('video_size_bytes'))) {
          try {
            return await fetchSupabaseTable(
              `courses?select=${COURSE_NO_VIDEO_COLUMNS}&is_visible=eq.true&order=display_order.asc`
            )
          } catch {
            // fall through to legacy check
          }
        }
      }
    }
    if (err?.status === 400 && (body.includes('video') || body.includes('video_size_bytes'))) {
      try {
        return await fetchSupabaseTable(
          `courses?select=${COURSE_NO_VIDEO_COLUMNS}&is_visible=eq.true&order=display_order.asc`
        )
      } catch {
        // fall through to legacy check
      }
    }
    if (
      err?.status === 400 &&
      (body.includes('is_visible') || body.includes('is_upcoming') || body.includes('cover'))
    ) {
      return await fetchSupabaseTable(`courses?select=${LEGACY_COURSE_COLUMNS}&order=display_order.asc`)
    }
    throw err
  }
}

async function fetchTrainerProfile() {
  try {
    const rows = await fetchSupabaseTable(
      `trainer_profile?select=${TRAINER_FULL_COLUMNS}&id=eq.master-trainer&limit=1`
    )
    return Array.isArray(rows) ? rows[0] || null : null
  } catch (err: any) {
    const body = String(err?.body || '')
    if (err?.status === 400 && (body.includes('hero_kicker') || body.includes('stats'))) {
      try {
        const fallbackRows = await fetchSupabaseTable(
          `trainer_profile?select=${TRAINER_CORE_COLUMNS}&id=eq.master-trainer&limit=1`
        )
        return Array.isArray(fallbackRows) ? fallbackRows[0] || null : null
      } catch {
        return null
      }
    }
    return null
  }
}

async function fetchContestConfig() {
  try {
    const rows = await fetchSupabaseTable(
      `contest_config?select=${CONTEST_COLUMNS}&id=eq.active-contest&limit=1`
    )
    return Array.isArray(rows) ? rows[0] || null : null
  } catch (err: any) {
    const body = String(err?.body || '')
    if (
      err?.status === 400 &&
      (body.includes('topic') ||
        body.includes('gmeet_url') ||
        body.includes('start_date') ||
        body.includes('end_date') ||
        body.includes('show_prizes') ||
        body.includes('show_steps'))
    ) {
      try {
        const fallbackRows = await fetchSupabaseTable(
          `contest_config?select=${CONTEST_LEGACY_COLUMNS}&id=eq.active-contest&limit=1`
        )
        return Array.isArray(fallbackRows) ? fallbackRows[0] || null : null
      } catch {
        return null
      }
    }
    return null
  }
}

async function fetchStudentRatingImages() {
  try {
    const rows = await fetchSupabaseTable(
      `student_rating_images?select=${STUDENT_RATING_COLUMNS}&order=display_order.asc,created_at.desc`
    )
    return Array.isArray(rows) ? rows : []
  } catch {
    return null
  }
}

async function fetchSlotSchedule() {
  try {
    const [rules, exceptions] = await Promise.all([
      fetchSupabaseTable(
        `slot_rules?select=${SLOT_RULE_COLUMNS}&is_active=eq.true&order=start_time.asc,start_date.asc`
      ),
      fetchSupabaseTable(
        `slot_exceptions?select=${SLOT_EXCEPTION_COLUMNS}&order=exception_date.asc`
      ),
    ])
    return {
      rules: Array.isArray(rules) ? rules : [],
      exceptions: Array.isArray(exceptions) ? exceptions : [],
    }
  } catch {
    return null
  }
}

async function fetchOffersConfig() {
  try {
    const rows = await fetchSupabaseTable(
      `offers_config?select=${OFFERS_COLUMNS}&id=eq.active-offers&limit=1`
    )
    return Array.isArray(rows) ? rows[0] || null : null
  } catch {
    return null
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method Not Allowed' })
  }

  try {
    const fresh = req.query?.fresh === '1'
    const [courses, testimonials, trainerProfile, contestConfig, studentRatingImages, slotSchedule, offersConfig] = await Promise.all([
      fetchVisibleCourses(),
      fetchSupabaseTable(
        `testimonials?select=${TESTIMONIAL_COLUMNS}&is_active=eq.true&order=display_order.asc,created_at.desc`
      ),
      fetchTrainerProfile(),
      fetchContestConfig(),
      fetchStudentRatingImages(),
      fetchSlotSchedule(),
      fetchOffersConfig(),
    ])

    res.setHeader(
      'Cache-Control',
      fresh ? 'no-store' : 'public, s-maxage=60, stale-while-revalidate=300'
    )
    return res.status(200).json({ courses, testimonials, trainerProfile, contestConfig, studentRatingImages, slotSchedule, offersConfig })
  } catch (error: any) {
    console.error('Error in /api/home-data:', error)
    return res.status(500).json({ error: error?.message || 'Failed to load home data' })
  }
}
