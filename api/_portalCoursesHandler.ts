import {
  createR2PresignedUpload,
  deleteR2ObjectByUrl,
  getR2ConfigStatus,
  type R2Config,
} from './_r2Storage.ts'

export const COURSE_MARKER_PARENT_ID = '__portal_course__'
export const COURSE_MARKER_LINK = 'portal-course://metadata'

interface PortalVideoRow {
  id: string
  name: string
  link: string
  parent_id: string | null
  child_id: string | null
  created_at: string
  updated_at: string
}

export interface PortalCourseRecord {
  id: string
  name: string
  parts: number[]
  created_at: string
  updated_at: string
}

export interface PortalVideoRecord {
  id: string
  name: string
  link: string
  course_id: string | null
  part_no: number | null
  created_at: string
  updated_at: string
}

export interface HandlerInput {
  method: string
  body?: any
  headers?: Record<string, string | string[] | undefined>
  supabaseUrl: string
  serviceRoleKey: string
  adminPasskey: string
  r2Config?: R2Config
}

export interface HandlerResult {
  status: number
  payload: any
}

function isCourseRow(row: PortalVideoRow): boolean {
  return row.parent_id === COURSE_MARKER_PARENT_ID && row.link === COURSE_MARKER_LINK
}

function normalizeParts(raw: unknown): number[] {
  if (!Array.isArray(raw)) return []
  const set = new Set<number>()
  for (const item of raw) {
    const n = Number(item)
    if (Number.isInteger(n) && n > 0 && n <= 500) {
      set.add(n)
    }
  }
  return Array.from(set).sort((a, b) => a - b)
}

function parseCourseParts(childId: string | null): number[] {
  if (!childId) return []
  try {
    const parsed = JSON.parse(childId)
    return normalizeParts(parsed?.parts)
  } catch {
    return []
  }
}

function parsePartNo(childId: string | null): number | null {
  if (!childId) return null
  const n = Number(childId.trim())
  return Number.isInteger(n) && n > 0 ? n : null
}

function toPortalVideoRecord(row: PortalVideoRow): PortalVideoRecord {
  const courseId =
    row.parent_id && row.parent_id !== COURSE_MARKER_PARENT_ID ? row.parent_id : null
  return {
    id: row.id,
    name: row.name,
    link: row.link,
    course_id: courseId,
    part_no: courseId ? parsePartNo(row.child_id) : null,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

function toPortalCourseRecord(
  row: PortalVideoRow,
  mappedVideos: PortalVideoRecord[] = []
): PortalCourseRecord {
  const storedParts = parseCourseParts(row.child_id)
  const videoParts = mappedVideos
    .filter(v => v.course_id === row.id && v.part_no !== null)
    .map(v => v.part_no as number)
  const parts = normalizeParts([...storedParts, ...videoParts])
  return {
    id: row.id,
    name: row.name,
    parts,
    created_at: row.created_at,
    updated_at: row.updated_at,
  }
}

async function supabaseRest(
  supabaseUrl: string,
  serviceRoleKey: string,
  path: string,
  init: RequestInit = {}
): Promise<any> {
  const res = await fetch(`${supabaseUrl}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  })

  const text = await res.text()
  let parsed: any = null
  if (text) {
    try {
      parsed = JSON.parse(text)
    } catch {
      parsed = text
    }
  }

  if (!res.ok) {
    const msg =
      (parsed && typeof parsed === 'object' && (parsed.message || parsed.error || parsed.hint)) ||
      `Supabase error (${res.status})`
    const err: any = new Error(String(msg))
    err.status = res.status
    throw err
  }

  return parsed
}

function getHeader(
  headers: Record<string, string | string[] | undefined> | undefined,
  name: string
): string {
  if (!headers) return ''
  const target = name.toLowerCase()
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target) {
      return Array.isArray(v) ? String(v[0] || '') : String(v || '')
    }
  }
  return ''
}

export async function handlePortalCoursesRequest(
  input: HandlerInput
): Promise<HandlerResult> {
  const { method, body, headers, supabaseUrl, serviceRoleKey, adminPasskey } = input
  const r2Config: R2Config = input.r2Config || {
    accountId: '',
    accessKeyId: '',
    secretAccessKey: '',
    bucketName: '',
    publicUrl: '',
  }
  const r2Status = getR2ConfigStatus(r2Config)

  const providedKey = getHeader(headers, 'x-admin-passkey')
  if (!providedKey || providedKey !== adminPasskey) {
    return { status: 401, payload: { error: 'Unauthorized admin request' } }
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return {
      status: 500,
      payload: {
        error: 'Server missing SUPABASE_SERVICE_ROLE_KEY. Add it to .env.local or deployment environment.',
      },
    }
  }

  try {
    if (method === 'GET') {
      const rows: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        'portal_videos?select=id,name,link,parent_id,child_id,created_at,updated_at&order=created_at.asc'
      )

      const courseRows = rows.filter(isCourseRow)
      const videos = rows.filter(r => !isCourseRow(r)).map(toPortalVideoRecord)
      const courses = courseRows.map(r => toPortalCourseRecord(r, videos))

      return {
        status: 200,
        payload: {
          courses,
          videos,
          r2Configured: r2Status.configured,
          r2MissingKeys: r2Status.missing,
        },
      }
    }

    if (method !== 'POST') {
      return { status: 405, payload: { error: 'Method Not Allowed' } }
    }

    const action = String(body?.action || '').trim()

    if (action === 'create-course') {
      const name = String(body?.name || '').trim()
      if (!name) {
        return { status: 400, payload: { error: 'Course name is required' } }
      }

      let parts = normalizeParts(body?.parts)
      if (parts.length === 0) {
        const countRaw = Number(body?.partsCount ?? 1)
        const count = Number.isInteger(countRaw) && countRaw >= 1 && countRaw <= 100 ? countRaw : 1
        parts = Array.from({ length: count }, (_, idx) => idx + 1)
      }

      const inserted: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        'portal_videos',
        {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            name,
            link: COURSE_MARKER_LINK,
            parent_id: COURSE_MARKER_PARENT_ID,
            child_id: JSON.stringify({ parts }),
          }),
        }
      )

      const row = Array.isArray(inserted) ? inserted[0] : inserted
      return {
        status: 201,
        payload: { course: toPortalCourseRecord(row) },
      }
    }

    if (action === 'update-course') {
      const courseId = String(body?.courseId || '').trim()
      if (!courseId) {
        return { status: 400, payload: { error: 'courseId is required' } }
      }

      const existingRows: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(courseId)}&select=id,name,link,parent_id,child_id,created_at,updated_at&limit=1`
      )
      const existing = existingRows[0]
      if (!existing || !isCourseRow(existing)) {
        return { status: 404, payload: { error: 'Portal course not found' } }
      }

      const nextName =
        body?.name !== undefined ? String(body.name).trim() : existing.name
      if (!nextName) {
        return { status: 400, payload: { error: 'Course name cannot be empty' } }
      }

      const oldParts = parseCourseParts(existing.child_id)
      const nextParts =
        body?.parts !== undefined ? normalizeParts(body.parts) : oldParts

      // Unmap any videos assigned to parts that were removed
      const removedParts = oldParts.filter(p => !nextParts.includes(p))
      if (removedParts.length > 0) {
        const mappedVideos: PortalVideoRow[] = await supabaseRest(
          supabaseUrl,
          serviceRoleKey,
          `portal_videos?parent_id=eq.${encodeURIComponent(courseId)}&select=id,child_id`
        )
        const toUnmapIds = mappedVideos
          .filter(v => {
            const p = parsePartNo(v.child_id)
            return p !== null && removedParts.includes(p)
          })
          .map(v => v.id)

        if (toUnmapIds.length > 0) {
          const inList = toUnmapIds.map(id => encodeURIComponent(id)).join(',')
          await supabaseRest(
            supabaseUrl,
            serviceRoleKey,
            `portal_videos?id=in.(${inList})`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                parent_id: null,
                child_id: null,
                updated_at: new Date().toISOString(),
              }),
            }
          )
        }
      }

      const updated: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(courseId)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            name: nextName,
            child_id: JSON.stringify({ parts: nextParts }),
            updated_at: new Date().toISOString(),
          }),
        }
      )

      const updatedRow = Array.isArray(updated) ? updated[0] : updated
      return {
        status: 200,
        payload: { course: toPortalCourseRecord(updatedRow) },
      }
    }

    if (action === 'delete-course') {
      const courseId = String(body?.courseId || '').trim()
      if (!courseId) {
        return { status: 400, payload: { error: 'courseId is required' } }
      }

      // Safely unmap videos assigned to this course without deleting video rows
      await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?parent_id=eq.${encodeURIComponent(courseId)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            parent_id: null,
            child_id: null,
            updated_at: new Date().toISOString(),
          }),
        }
      )

      await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(courseId)}&parent_id=eq.${encodeURIComponent(COURSE_MARKER_PARENT_ID)}`,
        { method: 'DELETE' }
      )

      return { status: 200, payload: { success: true } }
    }

    if (action === 'map-video') {
      const videoId = String(body?.videoId || '').trim()
      const courseId = String(body?.courseId || '').trim()
      const partNo = Number(body?.partNo)

      if (!videoId || !courseId || !Number.isInteger(partNo) || partNo <= 0 || partNo > 500) {
        return {
          status: 400,
          payload: { error: 'Valid videoId, courseId, and positive integer partNo are required' },
        }
      }

      const [courseRows, videoRows]: [PortalVideoRow[], PortalVideoRow[]] = await Promise.all([
        supabaseRest(
          supabaseUrl,
          serviceRoleKey,
          `portal_videos?id=eq.${encodeURIComponent(courseId)}&select=id,name,link,parent_id,child_id,created_at,updated_at&limit=1`
        ),
        supabaseRest(
          supabaseUrl,
          serviceRoleKey,
          `portal_videos?id=eq.${encodeURIComponent(videoId)}&select=id,name,link,parent_id,child_id,created_at,updated_at&limit=1`
        ),
      ])

      const courseRow = courseRows[0]
      const videoRow = videoRows[0]

      if (!courseRow || !isCourseRow(courseRow)) {
        return { status: 404, payload: { error: 'Target portal course not found' } }
      }
      if (!videoRow || isCourseRow(videoRow)) {
        return { status: 404, payload: { error: 'Target video not found in portal_videos' } }
      }

      const existingParts = parseCourseParts(courseRow.child_id)
      if (!existingParts.includes(partNo)) {
        const nextParts = normalizeParts([...existingParts, partNo])
        await supabaseRest(
          supabaseUrl,
          serviceRoleKey,
          `portal_videos?id=eq.${encodeURIComponent(courseId)}`,
          {
            method: 'PATCH',
            body: JSON.stringify({
              child_id: JSON.stringify({ parts: nextParts }),
              updated_at: new Date().toISOString(),
            }),
          }
        )
      }

      const updated: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(videoId)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            parent_id: courseId,
            child_id: String(partNo),
            updated_at: new Date().toISOString(),
          }),
        }
      )

      const updatedVideo = Array.isArray(updated) ? updated[0] : updated
      return {
        status: 200,
        payload: { video: toPortalVideoRecord(updatedVideo) },
      }
    }

    if (action === 'unmap-video') {
      const videoId = String(body?.videoId || '').trim()
      if (!videoId) {
        return { status: 400, payload: { error: 'videoId is required' } }
      }

      const existingRows: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(videoId)}&select=id,name,link,parent_id,child_id,created_at,updated_at&limit=1`
      )
      const existing = existingRows[0]
      if (!existing || isCourseRow(existing)) {
        return { status: 404, payload: { error: 'Video not found' } }
      }

      const updated: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(videoId)}`,
        {
          method: 'PATCH',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            parent_id: null,
            child_id: null,
            updated_at: new Date().toISOString(),
          }),
        }
      )

      const updatedVideo = Array.isArray(updated) ? updated[0] : updated
      return {
        status: 200,
        payload: { video: toPortalVideoRecord(updatedVideo) },
      }
    }

    if (action === 'get-r2-upload-url') {
      if (!r2Status.configured) {
        return {
          status: 400,
          payload: {
            error: `Cloudflare R2 is not configured yet. Missing env vars: ${r2Status.missing.join(', ')}`,
          },
        }
      }

      const fileName = String(body?.fileName || '').trim()
      const contentType = String(body?.contentType || 'video/mp4').trim()
      if (!fileName) {
        return { status: 400, payload: { error: 'fileName is required' } }
      }

      const presigned = await createR2PresignedUpload(r2Config, {
        fileName,
        contentType,
      })

      return { status: 200, payload: presigned }
    }

    if (action === 'create-video') {
      const name = String(body?.name || '').trim()
      const link = String(body?.link || '').trim()
      const courseId = body?.courseId ? String(body.courseId).trim() : null
      const partNoRaw = body?.partNo !== undefined && body?.partNo !== null ? Number(body.partNo) : null

      if (!name) {
        return { status: 400, payload: { error: 'Video name is required' } }
      }
      try {
        const parsedUrl = new URL(link)
        if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
          return { status: 400, payload: { error: 'Video link must start with http:// or https://' } }
        }
      } catch {
        return { status: 400, payload: { error: 'Please provide a valid video URL' } }
      }

      let resolvedCourseId: string | null = null
      let resolvedPartNo: number | null = null

      if (courseId) {
        if (!Number.isInteger(partNoRaw) || (partNoRaw as number) <= 0 || (partNoRaw as number) > 500) {
          return {
            status: 400,
            payload: { error: 'Valid positive Part No is required when mapping on creation' },
          }
        }
        const courseRows: PortalVideoRow[] = await supabaseRest(
          supabaseUrl,
          serviceRoleKey,
          `portal_videos?id=eq.${encodeURIComponent(courseId)}&select=id,name,link,parent_id,child_id,created_at,updated_at&limit=1`
        )
        const courseRow = courseRows[0]
        if (!courseRow || !isCourseRow(courseRow)) {
          return { status: 404, payload: { error: 'Target portal course not found' } }
        }

        const existingParts = parseCourseParts(courseRow.child_id)
        if (!existingParts.includes(partNoRaw as number)) {
          const nextParts = normalizeParts([...existingParts, partNoRaw as number])
          await supabaseRest(
            supabaseUrl,
            serviceRoleKey,
            `portal_videos?id=eq.${encodeURIComponent(courseId)}`,
            {
              method: 'PATCH',
              body: JSON.stringify({
                child_id: JSON.stringify({ parts: nextParts }),
                updated_at: new Date().toISOString(),
              }),
            }
          )
        }
        resolvedCourseId = courseId
        resolvedPartNo = partNoRaw as number
      }

      const inserted: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        'portal_videos',
        {
          method: 'POST',
          headers: { Prefer: 'return=representation' },
          body: JSON.stringify({
            name,
            link,
            parent_id: resolvedCourseId,
            child_id: resolvedPartNo !== null ? String(resolvedPartNo) : null,
          }),
        }
      )

      const row = Array.isArray(inserted) ? inserted[0] : inserted
      return { status: 201, payload: { video: toPortalVideoRecord(row) } }
    }

    if (action === 'delete-video') {
      const videoId = String(body?.videoId || '').trim()
      if (!videoId) {
        return { status: 400, payload: { error: 'videoId is required' } }
      }

      const existingRows: PortalVideoRow[] = await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(videoId)}&select=id,name,link,parent_id,child_id,created_at,updated_at&limit=1`
      )
      const existing = existingRows[0]
      if (!existing || isCourseRow(existing)) {
        return { status: 404, payload: { error: 'Video not found in portal_videos' } }
      }

      if (r2Status.configured) {
        await deleteR2ObjectByUrl(r2Config, existing.link).catch(() => false)
      }

      await supabaseRest(
        supabaseUrl,
        serviceRoleKey,
        `portal_videos?id=eq.${encodeURIComponent(videoId)}`,
        { method: 'DELETE' }
      )

      return { status: 200, payload: { success: true } }
    }

    return { status: 400, payload: { error: `Unknown action: ${action}` } }
  } catch (err: any) {
    return {
      status: err?.status && err.status >= 400 ? err.status : 500,
      payload: { error: err?.message || 'Portal courses API error' },
    }
  }
}
