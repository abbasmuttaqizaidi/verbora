import { supabase } from '../lib/supabase'
import { executeQuery } from './client'
import { ApiResponse, Course, CourseId, UpdateCourseInput } from '../types/database'

export const DEFAULT_INITIAL_COURSES: Course[] = [
  {
    id: 'spoken-english',
    title: 'Spoken English',
    tagline: 'Speak fluently. Connect naturally.',
    short: 'Speak fluently. Be confident.',
    summary: 'Build the confidence to express yourself clearly in everyday conversations, discussions, and new situations.',
    topics: ['Everyday conversation practice', 'Pronunciation and clarity', 'Vocabulary in real situations', 'Building fluency without hesitation'],
    iconClass: 'aqua',
    cover: 'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809123/verbora/courses/spoken-english.png',
    cover_size_bytes: 1951266,
    fee_amount: 4999,
    discount_percent: 20,
    display_order: 1,
    is_visible: true,
  },
  {
    id: 'business-english',
    title: 'Business English',
    tagline: 'Sound clear. Work confidently.',
    short: 'Excel professionally.',
    summary: 'Communicate with clarity at work, from professional emails and meetings to presenting your ideas with confidence.',
    topics: ['Professional conversations', 'Meetings and workplace vocabulary', 'Email and written communication', 'Confident presentations'],
    iconClass: 'purple',
    cover: 'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809124/verbora/courses/business-english.png',
    cover_size_bytes: 1772573,
    fee_amount: 6999,
    discount_percent: 25,
    display_order: 2,
    is_visible: true,
  },
  {
    id: 'public-speaking',
    title: 'Public Speaking',
    tagline: 'Find your voice. Own the room.',
    short: 'Speak with impact.',
    summary: 'Learn to organize your thoughts, speak with presence, and deliver a message that people remember.',
    topics: ['Structuring a compelling talk', 'Voice and body language', 'Handling nerves and questions', 'Storytelling and audience connection'],
    iconClass: 'mint',
    cover: 'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809125/verbora/courses/public-speaking.png',
    cover_size_bytes: 1959697,
    fee_amount: 5999,
    discount_percent: 15,
    display_order: 3,
    is_visible: true,
  },
  {
    id: 'interview-preparation',
    title: 'Interview Preparation',
    tagline: 'Show your strengths. Get ready.',
    short: 'Get Hired.',
    summary: 'Practice answering questions, communicating your strengths, and approaching important interviews with greater confidence.',
    topics: ['Introducing yourself effectively', 'Common interview scenarios', 'Answer structure and delivery', 'Mock interviews and feedback'],
    iconClass: 'amber',
    cover: 'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809126/verbora/courses/interview-preparation.png',
    cover_size_bytes: 2007908,
    fee_amount: 4499,
    discount_percent: 20,
    display_order: 4,
    is_visible: true,
  },
  {
    id: 'personality-development',
    title: 'Personality Development',
    tagline: 'Unlock your potential. Be your best.',
    short: 'Be Your Best.',
    summary: 'Develop personal presence, emotional intelligence, body language, and the mindset to succeed in personal and professional life.',
    topics: ['Body language and self-presence', 'Active listening and emotional intelligence', 'Overcoming self-doubt and hesitation', 'Etiquette and professional demeanor'],
    iconClass: 'teal',
    cover: 'https://res.cloudinary.com/mtjv4nu9/image/upload/v1795809128/verbora/courses/personality-development.png',
    cover_size_bytes: 1853331,
    fee_amount: 5499,
    discount_percent: 30,
    display_order: 5,
    is_visible: true,
  },
  {
    id: 'executive-communication',
    title: 'Executive Communication',
    tagline: 'Lead conversations. Influence rooms.',
    short: 'Lead with presence.',
    summary: 'Master high-stakes stakeholder conversations, strategic persuasion, leadership presence, and crisp executive storytelling.',
    topics: ['Boardroom & stakeholder pitching', 'Persuasive framing & conciseness', 'Handling tough Q&A with poise', 'Cross-cultural leadership fluency'],
    iconClass: 'aqua',
    cover: '/assets/courses-cover/executive-communication.png',
    cover_size_bytes: 1499167,
    fee_amount: 7999,
    discount_percent: 20,
    display_order: 6,
    is_visible: true,
  },
]

// In-memory runtime cache
let inMemoryCourses: Course[] = [...DEFAULT_INITIAL_COURSES]
let lastCoursesDbError: string | null = null

export function getCoursesDbError(): string | null {
  return lastCoursesDbError
}

function mapCourseRow(row: any, def: Course): Course {
  const hasExplicitCoverField = row.cover !== undefined
  const resolvedCover = hasExplicitCoverField ? (row.cover || '') : def.cover
  const resolvedCoverBytes =
    !resolvedCover
      ? 0
      : row.cover_size_bytes !== undefined && row.cover_size_bytes !== null
        ? Number(row.cover_size_bytes)
        : (def.cover_size_bytes ?? 0)

  const hasExplicitBannerField = row.banner !== undefined
  const resolvedBanner = hasExplicitBannerField
    ? (row.banner ? String(row.banner).trim() : '')
    : (def.banner || '')
  const resolvedBannerBytes =
    !resolvedBanner
      ? 0
      : row.banner_size_bytes !== undefined && row.banner_size_bytes !== null
        ? Number(row.banner_size_bytes)
        : (def.banner_size_bytes ?? 0)

  const resolvedVideo = row.video ? String(row.video) : ''
  const resolvedVideoBytes =
    !resolvedVideo
      ? 0
      : row.video_size_bytes !== undefined && row.video_size_bytes !== null
        ? Number(row.video_size_bytes)
        : 0

  return {
    ...def,
    title: row.title || def.title,
    summary: row.summary || def.summary,
    tagline: row.tagline || def.tagline,
    short: row.short || def.short,
    cover: resolvedCover,
    cover_size_bytes: resolvedCoverBytes,
    banner: resolvedBanner,
    banner_size_bytes: resolvedBannerBytes,
    video: resolvedVideo,
    video_size_bytes: resolvedVideoBytes,
    fee_amount: Number(row.fee_amount ?? def.fee_amount),
    discount_percent: Number(row.discount_percent ?? def.discount_percent),
    display_order: Number(row.display_order ?? def.display_order),
    is_visible: row.is_visible === undefined ? true : Boolean(row.is_visible),
    is_upcoming: row.is_upcoming === undefined ? false : Boolean(row.is_upcoming),
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

export function mergeCourseRows(rows: any[]): Course[] {
  return DEFAULT_INITIAL_COURSES.map((def, index) => {
    const row = rows.find((d: any) => d.id === def.id)
    if (!row) return { ...def, display_order: def.display_order ?? index + 1 }
    return mapCourseRow(row, def)
  }).sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
}

/**
 * Maps ONLY courses returned by the API whose visibility is enabled (is_visible !== false).
 * Does NOT resurrect hidden courses from DEFAULT_INITIAL_COURSES.
 */
export function mergeVisibleCourseRows(rows: any[]): Course[] {
  const mapped: Course[] = []
  for (const row of rows) {
    if (row?.is_visible === false) continue
    const def = DEFAULT_INITIAL_COURSES.find(d => d.id === row?.id)
    if (!def) continue
    mapped.push(mapCourseRow(row, def))
  }
  return mapped.sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
}

const LEGACY_COURSE_COLUMNS =
  'id,title,tagline,short,summary,fee_amount,discount_percent,display_order,created_at,updated_at'
const COURSE_NO_VIDEO_COLUMNS =
  'id,title,tagline,short,summary,cover,cover_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
const COURSE_NO_BANNER_COLUMNS =
  'id,title,tagline,short,summary,cover,cover_size_bytes,video,video_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'
const COURSE_COLUMNS =
  'id,title,tagline,short,summary,cover,cover_size_bytes,banner,banner_size_bytes,video,video_size_bytes,fee_amount,discount_percent,display_order,is_visible,is_upcoming,created_at,updated_at'

function isMissingCourseBannerColumnError(error: any): boolean {
  const msg = String(error?.message || error?.details || '').toLowerCase()
  return msg.includes('banner') || msg.includes('banner_size_bytes')
}

function isMissingCourseVideoColumnError(error: any): boolean {
  const msg = String(error?.message || error?.details || '').toLowerCase()
  return msg.includes('video') || msg.includes('video_size_bytes')
}

function isMissingCourseColumnError(error: any): boolean {
  const msg = String(error?.message || error?.details || '').toLowerCase()
  return (
    msg.includes('is_visible') ||
    msg.includes('is_upcoming') ||
    msg.includes('cover') ||
    msg.includes('cover_size_bytes') ||
    msg.includes('banner') ||
    msg.includes('banner_size_bytes') ||
    msg.includes('video') ||
    msg.includes('video_size_bytes')
  )
}

async function queryCoursesWithFallback(visibleOnly: boolean) {
  const runSelect = (columns: string, filterVisible: boolean) => {
    let query = supabase.from('courses').select(columns)
    if (filterVisible) {
      query = query.eq('is_visible', true)
    }
    return query.order('display_order', { ascending: true })
  }

  let { data, error } = await runSelect(COURSE_COLUMNS, visibleOnly)
  let missingSchemaColumn = false

  if (error && isMissingCourseBannerColumnError(error)) {
    missingSchemaColumn = true
    const withoutBanner = await runSelect(COURSE_NO_BANNER_COLUMNS, visibleOnly)
    data = withoutBanner.data as any
    error = withoutBanner.error
  }

  if (error && isMissingCourseVideoColumnError(error)) {
    missingSchemaColumn = true
    const withoutVideo = await runSelect(COURSE_NO_VIDEO_COLUMNS, visibleOnly)
    data = withoutVideo.data as any
    error = withoutVideo.error
  }

  if (error && isMissingCourseColumnError(error)) {
    missingSchemaColumn = true
    const legacy = await runSelect(LEGACY_COURSE_COLUMNS, false)
    data = legacy.data as any
    error = legacy.error
  }

  return { data: data as any[] | null, error, missingSchemaColumn }
}

/**
 * Fetch all official courses for Admin (ordered by display_order, including hidden ones)
 */
export async function getCourses(): Promise<ApiResponse<Course[]>> {
  return executeQuery(async () => {
    const { data, error, missingSchemaColumn } = await queryCoursesWithFallback(false)

    if (error) {
      lastCoursesDbError = error.message || 'Unable to reach public.courses table in Supabase.'
      return { data: inMemoryCourses, error: null }
    }

    lastCoursesDbError = missingSchemaColumn
      ? 'Course columns (cover / banner / video / is_visible / is_upcoming) not found yet — run supabase/schema.sql to enable persistent course media and settings.'
      : null

    if (data && data.length > 0) {
      // Auto-seed any newly added official courses missing from Supabase (only when schema is up-to-date)
      const existingIds = new Set(data.map((d: any) => d.id))
      const missingDefs = DEFAULT_INITIAL_COURSES.filter(def => !existingIds.has(def.id))
      let workingRows = data

      if (!missingSchemaColumn && missingDefs.length > 0) {
        const { data: insertedMissing } = await supabase
          .from('courses')
          .upsert(
            missingDefs.map(c => ({
              id: c.id,
              title: c.title,
              tagline: c.tagline,
              short: c.short,
              summary: c.summary,
              fee_amount: c.fee_amount,
              discount_percent: c.discount_percent,
              display_order: c.display_order,
              is_visible: c.is_visible ?? true,
              is_upcoming: c.is_upcoming ?? false,
            }))
          )
          .select(COURSE_COLUMNS)

        if (insertedMissing && insertedMissing.length > 0) {
          workingRows = [...data, ...insertedMissing]
        }
      }

      const merged = mergeCourseRows(workingRows)
      inMemoryCourses = merged
      return { data: merged, error: null }
    }

    // Table exists but has 0 rows — seed all 6 official courses automatically
    const seedRows = DEFAULT_INITIAL_COURSES.map(c => ({
      id: c.id,
      title: c.title,
      tagline: c.tagline,
      short: c.short,
      summary: c.summary,
      fee_amount: c.fee_amount,
      discount_percent: c.discount_percent,
      display_order: c.display_order,
      ...(missingSchemaColumn ? {} : { is_visible: c.is_visible ?? true, is_upcoming: c.is_upcoming ?? false }),
    }))

    const { data: seeded, error: seedError } = await supabase
      .from('courses')
      .upsert(seedRows)
      .select()

    if (!seedError && seeded && seeded.length > 0) {
      const merged = mergeCourseRows(seeded)
      inMemoryCourses = merged
      return { data: merged, error: null }
    }

    return { data: inMemoryCourses, error: null }
  }, inMemoryCourses)
}

/**
 * Fetch ONLY courses where is_visible = true for public Home / frontend views.
 */
export async function getVisibleCourses(): Promise<ApiResponse<Course[]>> {
  const fallbackVisible = inMemoryCourses.filter(c => c.is_visible !== false)
  return executeQuery(async () => {
    const { data, error } = await queryCoursesWithFallback(true)

    if (error) {
      return { data: fallbackVisible, error: null }
    }

    return { data: mergeVisibleCourseRows(data || []), error: null }
  }, fallbackVisible)
}

/**
 * Update course details (title, summary, tagline, short, fees, discount, visibility, upcoming)
 */
export async function updateCourse(
  id: CourseId,
  updates: UpdateCourseInput
): Promise<ApiResponse<Course>> {
  const defaultDef = DEFAULT_INITIAL_COURSES.find(c => c.id === id)
  if (!defaultDef) {
    return {
      data: null,
      error: `Invalid course ID "${id}".`,
      success: false,
    }
  }

  const existing = inMemoryCourses.find(c => c.id === id) || defaultDef
  const safeFee = updates.fee_amount !== undefined
    ? Math.max(0, Math.round(Number(updates.fee_amount) || 0))
    : existing.fee_amount
  const safeDiscount = updates.discount_percent !== undefined
    ? Math.min(100, Math.max(0, Math.round(Number(updates.discount_percent) || 0)))
    : existing.discount_percent
  const safeVisible = updates.is_visible !== undefined
    ? Boolean(updates.is_visible)
    : existing.is_visible !== false
  const safeUpcoming = updates.is_upcoming !== undefined
    ? Boolean(updates.is_upcoming)
    : Boolean(existing.is_upcoming)

  const nextCover =
    updates.cover !== undefined ? updates.cover.trim() : existing.cover
  const nextCoverBytes =
    !nextCover
      ? 0
      : updates.cover_size_bytes !== undefined && updates.cover_size_bytes !== null
        ? Math.max(0, Number(updates.cover_size_bytes) || 0)
        : (existing.cover_size_bytes ?? defaultDef.cover_size_bytes ?? 0)

  const nextBanner =
    updates.banner !== undefined ? (updates.banner || '').trim() : (existing.banner || '')
  const nextBannerBytes =
    !nextBanner
      ? 0
      : updates.banner_size_bytes !== undefined && updates.banner_size_bytes !== null
        ? Math.max(0, Number(updates.banner_size_bytes) || 0)
        : (existing.banner_size_bytes ?? 0)

  const nextVideo =
    updates.video !== undefined ? (updates.video || '').trim() : (existing.video || '')
  const nextVideoBytes =
    !nextVideo
      ? 0
      : updates.video_size_bytes !== undefined && updates.video_size_bytes !== null
        ? Math.max(0, Number(updates.video_size_bytes) || 0)
        : (existing.video_size_bytes ?? 0)

  const nextDisplayOrder =
    updates.display_order !== undefined && updates.display_order !== null
      ? Math.max(0, Math.round(Number(updates.display_order) || 0))
      : (existing.display_order ?? defaultDef.display_order ?? 0)

  const updatedRecord: Course = {
    ...existing,
    title: updates.title !== undefined && updates.title.trim() ? updates.title.trim() : existing.title,
    summary: updates.summary !== undefined ? updates.summary.trim() : existing.summary,
    tagline: updates.tagline !== undefined ? updates.tagline.trim() : existing.tagline,
    short: updates.short !== undefined ? updates.short.trim() : existing.short,
    cover: nextCover,
    cover_size_bytes: nextCoverBytes,
    banner: nextBanner,
    banner_size_bytes: nextBannerBytes,
    video: nextVideo,
    video_size_bytes: nextVideoBytes,
    fee_amount: safeFee,
    discount_percent: safeDiscount,
    display_order: nextDisplayOrder,
    is_visible: safeVisible,
    is_upcoming: safeUpcoming,
    updated_at: new Date().toISOString(),
  }

  const res = await executeQuery(async () => {
    const { data, error, missingBannerCol } = await upsertCoursesWithFallback([updatedRecord])

    if (error) {
      lastCoursesDbError = error.message || 'Failed to save course to Supabase.'
      return { data: null, error }
    }

    lastCoursesDbError = missingBannerCol
      ? 'Banner columns (banner / banner_size_bytes) not found in Supabase yet — run supabase/schema.sql in Supabase SQL Editor so uploaded course banners persist.'
      : null
    if (data && data.length > 0) {
      const mergedFromRow = mergeCourseRows(data).find(c => c.id === id) || updatedRecord
      const merged = missingBannerCol
        ? {
            ...mergedFromRow,
            banner: updatedRecord.banner,
            banner_size_bytes: updatedRecord.banner_size_bytes,
          }
        : mergedFromRow
      inMemoryCourses = inMemoryCourses
        .map(c => (c.id === id ? merged : c))
        .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      return { data: merged, error: null }
    }

    inMemoryCourses = inMemoryCourses
      .map(c => (c.id === id ? updatedRecord : c))
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    return { data: updatedRecord, error: null }
  }, updatedRecord)

  if (res.success && res.data) {
    inMemoryCourses = inMemoryCourses
      .map(c => (c.id === id ? res.data! : c))
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
  }

  return res
}

function buildCourseUpsertRow(course: Course, includeBanner: boolean) {
  const baseRow = {
    id: course.id,
    title: course.title,
    tagline: course.tagline,
    short: course.short,
    summary: course.summary,
    cover: course.cover || null,
    cover_size_bytes: course.cover_size_bytes ?? 0,
    video: course.video || null,
    video_size_bytes: course.video_size_bytes ?? 0,
    fee_amount: course.fee_amount,
    discount_percent: course.discount_percent,
    display_order: course.display_order ?? 0,
    is_visible: course.is_visible !== false,
    is_upcoming: Boolean(course.is_upcoming),
    updated_at: course.updated_at || new Date().toISOString(),
  }
  return includeBanner
    ? {
        ...baseRow,
        banner: course.banner || null,
        banner_size_bytes: course.banner_size_bytes ?? 0,
      }
    : baseRow
}

async function upsertCoursesWithFallback(records: Course[]) {
  let { data, error } = await supabase
    .from('courses')
    .upsert(records.map(r => buildCourseUpsertRow(r, true)))
    .select()

  let missingBannerCol = false
  if (error && isMissingCourseBannerColumnError(error)) {
    missingBannerCol = true
    const retry = await supabase
      .from('courses')
      .upsert(records.map(r => buildCourseUpsertRow(r, false)))
      .select()
    data = retry.data
    error = retry.error
  }

  return { data: data as any[] | null, error, missingBannerCol }
}

/**
 * Persist dragged/reordered course display_order sequence to Supabase.
 */
export async function reorderCourses(orderedIds: CourseId[]): Promise<ApiResponse<Course[]>> {
  const baseList = inMemoryCourses.length > 0 ? inMemoryCourses : DEFAULT_INITIAL_COURSES
  const uniqueIds = Array.from(new Set(orderedIds))
  for (const c of baseList) {
    if (!uniqueIds.includes(c.id)) {
      uniqueIds.push(c.id)
    }
  }

  const now = new Date().toISOString()
  const reorderedRecords: Course[] = []
  for (const id of uniqueIds) {
    const existing = baseList.find(c => c.id === id) || DEFAULT_INITIAL_COURSES.find(c => c.id === id)
    if (!existing) continue
    reorderedRecords.push({
      ...existing,
      display_order: reorderedRecords.length + 1,
      updated_at: now,
    })
  }

  const res = await executeQuery(async () => {
    const { data, error, missingBannerCol } = await upsertCoursesWithFallback(reorderedRecords)

    if (error) {
      lastCoursesDbError = error.message || 'Failed to save course order to Supabase.'
      return { data: null, error }
    }

    lastCoursesDbError = missingBannerCol
      ? 'Banner columns (banner / banner_size_bytes) not found in Supabase yet — run supabase/schema.sql in Supabase SQL Editor so uploaded course banners persist.'
      : null

    if (data && data.length > 0) {
      const merged = mergeCourseRows(data).map(item => {
        if (!missingBannerCol) return item
        const local = reorderedRecords.find(r => r.id === item.id)
        return local?.banner
          ? { ...item, banner: local.banner, banner_size_bytes: local.banner_size_bytes }
          : item
      })
      inMemoryCourses = merged
      return { data: merged, error: null }
    }

    inMemoryCourses = reorderedRecords
    return { data: reorderedRecords, error: null }
  }, reorderedRecords)

  if (res.success && res.data) {
    inMemoryCourses = res.data
  }

  return res
}
