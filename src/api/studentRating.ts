import { supabase } from '../lib/supabase'
import { executeQuery } from './client'
import {
  ApiResponse,
  CreateStudentRatingImageInput,
  StudentRatingImage,
} from '../types/database'

export const DEFAULT_STUDENT_RATING_AVATARS: StudentRatingImage[] = [
  {
    id: 'default-priya',
    created_at: '2026-01-01T00:00:00.000Z',
    image_url: '/assets/testimonials/priya.jpg',
    image_size_bytes: 0,
    label: 'VERBORA learner Priya',
    display_order: 1,
  },
  {
    id: 'default-rohit',
    created_at: '2026-01-01T00:00:00.000Z',
    image_url: '/assets/testimonials/rohit.jpg',
    image_size_bytes: 0,
    label: 'VERBORA learner Rohit',
    display_order: 2,
  },
  {
    id: 'default-sneha',
    created_at: '2026-01-01T00:00:00.000Z',
    image_url: '/assets/testimonials/sneha.jpg',
    image_size_bytes: 0,
    label: 'VERBORA learner Sneha',
    display_order: 3,
  },
  {
    id: 'default-aman',
    created_at: '2026-01-01T00:00:00.000Z',
    image_url: '/assets/testimonials/aman.jpg',
    image_size_bytes: 0,
    label: 'VERBORA learner Aman',
    display_order: 4,
  },
]

const STUDENT_RATING_COLUMNS =
  'id,created_at,image_url,image_size_bytes,label,display_order'

const LOCAL_FALLBACK_KEY = 'verbora_student_rating_images_fallback_v1'

let inMemoryStudentRatingImages: StudentRatingImage[] = []
let lastStudentRatingDbError: string | null = null

export function getStudentRatingDbError(): string | null {
  return lastStudentRatingDbError
}

function readLocalFallback(): StudentRatingImage[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return inMemoryStudentRatingImages
    }
    const raw = window.localStorage.getItem(LOCAL_FALLBACK_KEY)
    if (!raw) return inMemoryStudentRatingImages
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      inMemoryStudentRatingImages = parsed.map(mapStudentRatingRow).filter(r => Boolean(r.image_url))
      return inMemoryStudentRatingImages
    }
  } catch {
    // Ignore storage errors
  }
  return inMemoryStudentRatingImages
}

function writeLocalFallback(items: StudentRatingImage[]): void {
  inMemoryStudentRatingImages = items
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(LOCAL_FALLBACK_KEY, JSON.stringify(items))
    }
  } catch {
    // Ignore storage quota or private mode restrictions
  }
}

export function mapStudentRatingRow(row: any): StudentRatingImage {
  const imageUrl = typeof row?.image_url === 'string' ? row.image_url.trim() : ''
  return {
    id: String(row?.id || `sri-${Date.now()}`),
    created_at: String(row?.created_at || new Date().toISOString()),
    image_url: imageUrl,
    image_size_bytes:
      imageUrl.includes('cloudinary.com') && row?.image_size_bytes != null
        ? Math.max(0, Number(row.image_size_bytes) || 0)
        : 0,
    label: typeof row?.label === 'string' ? row.label : '',
    display_order:
      row?.display_order !== undefined && row?.display_order !== null
        ? Number(row.display_order) || 0
        : 0,
  }
}

export async function getStudentRatingImages(): Promise<ApiResponse<StudentRatingImage[]>> {
  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('student_rating_images')
      .select(STUDENT_RATING_COLUMNS)
      .order('display_order', { ascending: true })
      .order('created_at', { ascending: false })

    if (error) {
      lastStudentRatingDbError =
        error.message || 'Unable to reach public.student_rating_images table in Supabase.'
      return { data: readLocalFallback(), error: null }
    }

    lastStudentRatingDbError = null
    const mapped = Array.isArray(data)
      ? data.map(mapStudentRatingRow).filter(item => Boolean(item.image_url))
      : []
    inMemoryStudentRatingImages = mapped
    return { data: mapped, error: null }
  }, readLocalFallback())
}

export async function createStudentRatingImage(
  input: CreateStudentRatingImageInput
): Promise<ApiResponse<StudentRatingImage>> {
  const cleanUrl = input.image_url.trim()
  const newRecord: StudentRatingImage = {
    id: `sri-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    created_at: new Date().toISOString(),
    image_url: cleanUrl,
    image_size_bytes: cleanUrl.includes('cloudinary.com') ? Math.max(0, Number(input.image_size_bytes) || 0) : 0,
    label: (input.label || '').trim(),
    display_order: input.display_order ?? 0,
  }

  return executeQuery(async () => {
    const { data, error } = await supabase
      .from('student_rating_images')
      .insert({
        id: newRecord.id,
        image_url: newRecord.image_url,
        image_size_bytes: newRecord.image_size_bytes,
        label: newRecord.label,
        display_order: newRecord.display_order,
      })
      .select(STUDENT_RATING_COLUMNS)
      .single()

    if (error) {
      lastStudentRatingDbError =
        error.message || 'Unable to save to public.student_rating_images table in Supabase.'
      const nextFallback = [...readLocalFallback(), newRecord]
      writeLocalFallback(nextFallback)
      return { data: newRecord, error: null }
    }

    lastStudentRatingDbError = null
    const mapped = data ? mapStudentRatingRow(data) : newRecord
    inMemoryStudentRatingImages = [...inMemoryStudentRatingImages, mapped]
    return { data: mapped, error: null }
  }, newRecord)
}

export async function deleteStudentRatingImage(id: string): Promise<ApiResponse<boolean>> {
  inMemoryStudentRatingImages = inMemoryStudentRatingImages.filter(item => item.id !== id)
  const nextLocal = readLocalFallback().filter(item => item.id !== id)
  writeLocalFallback(nextLocal)

  return executeQuery(async () => {
    const { error } = await supabase
      .from('student_rating_images')
      .delete()
      .eq('id', id)

    if (error) {
      lastStudentRatingDbError =
        error.message || 'Unable to delete from public.student_rating_images table in Supabase.'
      return { data: true, error: null }
    }

    lastStudentRatingDbError = null
    return { data: true, error: null }
  }, true)
}

export async function reorderStudentRatingImages(
  orderedImages: StudentRatingImage[]
): Promise<ApiResponse<StudentRatingImage[]>> {
  const reordered: StudentRatingImage[] = orderedImages.map((item, idx) => ({
    ...item,
    display_order: idx + 1,
  }))
  inMemoryStudentRatingImages = reordered

  return executeQuery(async () => {
    const updates = reordered.map((item, idx) =>
      supabase
        .from('student_rating_images')
        .update({ display_order: idx + 1 })
        .eq('id', item.id)
    )
    const results = await Promise.all(updates)
    const firstError = results.find(r => r.error)?.error
    if (firstError) {
      lastStudentRatingDbError =
        firstError.message || 'Unable to reorder public.student_rating_images in Supabase.'
      writeLocalFallback(reordered)
      return { data: reordered, error: null }
    }

    lastStudentRatingDbError = null
    return { data: reordered, error: null }
  }, reordered)
}
