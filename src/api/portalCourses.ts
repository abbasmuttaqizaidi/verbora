import { ApiResponse, PortalCourse, PortalCoursesData, PortalVideo } from '../types/database'

const ADMIN_STORAGE_KEY = 'verbora_shivam_admin_auth'

function getAdminPasskeyHeader(): string {
  try {
    return sessionStorage.getItem(ADMIN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

async function requestPortalCourses<T>(
  method: 'GET' | 'POST',
  body?: Record<string, any>
): Promise<ApiResponse<T>> {
  try {
    const res = await fetch('/api/portal-courses', {
      method,
      headers: {
        'Content-Type': 'application/json',
        'x-admin-passkey': getAdminPasskeyHeader(),
      },
      body: method === 'POST' ? JSON.stringify(body || {}) : undefined,
      cache: 'no-store',
    })

    const data = await res.json().catch(() => null)
    if (!res.ok) {
      return {
        data: null,
        error: data?.error || `Request failed (${res.status})`,
        success: false,
      }
    }

    return {
      data: data as T,
      error: null,
      success: true,
    }
  } catch (err: any) {
    return {
      data: null,
      error: err?.message || 'Network error while reaching /api/portal-courses',
      success: false,
    }
  }
}

export async function getPortalCoursesData(): Promise<ApiResponse<PortalCoursesData>> {
  return requestPortalCourses<PortalCoursesData>('GET')
}

export async function createPortalCourse(input: {
  name: string
  partsCount?: number
  parts?: number[]
}): Promise<ApiResponse<{ course: PortalCourse }>> {
  return requestPortalCourses<{ course: PortalCourse }>('POST', {
    action: 'create-course',
    ...input,
  })
}

export async function updatePortalCourse(input: {
  courseId: string
  name?: string
  parts?: number[]
}): Promise<ApiResponse<{ course: PortalCourse }>> {
  return requestPortalCourses<{ course: PortalCourse }>('POST', {
    action: 'update-course',
    ...input,
  })
}

export async function deletePortalCourse(courseId: string): Promise<ApiResponse<{ success: boolean }>> {
  return requestPortalCourses<{ success: boolean }>('POST', {
    action: 'delete-course',
    courseId,
  })
}

export async function mapVideoToCoursePart(input: {
  videoId: string
  courseId: string
  partNo: number
}): Promise<ApiResponse<{ video: PortalVideo }>> {
  return requestPortalCourses<{ video: PortalVideo }>('POST', {
    action: 'map-video',
    ...input,
  })
}

export async function unmapVideoFromCourse(videoId: string): Promise<ApiResponse<{ video: PortalVideo }>> {
  return requestPortalCourses<{ video: PortalVideo }>('POST', {
    action: 'unmap-video',
    videoId,
  })
}

export async function createPortalVideo(input: {
  name: string
  link: string
  courseId?: string | null
  partNo?: number | null
}): Promise<ApiResponse<{ video: PortalVideo }>> {
  return requestPortalCourses<{ video: PortalVideo }>('POST', {
    action: 'create-video',
    ...input,
  })
}

export async function deletePortalVideo(videoId: string): Promise<ApiResponse<{ success: boolean }>> {
  return requestPortalCourses<{ success: boolean }>('POST', {
    action: 'delete-video',
    videoId,
  })
}

export async function uploadVideoToCloudflareR2(
  file: File,
  onProgress?: (percent: number) => void
): Promise<ApiResponse<{ publicUrl: string; objectKey: string }>> {
  const presignRes = await requestPortalCourses<{
    uploadUrl: string
    objectKey: string
    publicUrl: string
  }>('POST', {
    action: 'get-r2-upload-url',
    fileName: file.name,
    contentType: file.type || 'video/mp4',
  })

  if (!presignRes.success || !presignRes.data) {
    return {
      data: null,
      error: presignRes.error || 'Failed to get Cloudflare R2 upload URL',
      success: false,
    }
  }

  const { uploadUrl, publicUrl, objectKey } = presignRes.data

  return new Promise(resolve => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl, true)
    xhr.setRequestHeader('Content-Type', file.type || 'video/mp4')

    xhr.upload.onprogress = event => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100))
        onProgress(pct)
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        if (onProgress) onProgress(100)
        resolve({
          data: { publicUrl, objectKey },
          error: null,
          success: true,
        })
      } else {
        resolve({
          data: null,
          error: `R2 upload failed (HTTP ${xhr.status}). Check bucket CORS policy allows PUT from ${window.location.origin}.`,
          success: false,
        })
      }
    }

    xhr.onerror = () => {
      resolve({
        data: null,
        error: `Network/CORS error uploading to R2. Make sure R2 bucket CORS allows PUT from ${window.location.origin}.`,
        success: false,
      })
    }

    xhr.send(file)
  })
}
