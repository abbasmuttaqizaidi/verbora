export type VideoPreviewSource =
  | { kind: 'youtube'; videoId: string; src: string }
  | { kind: 'iframe'; src: string; provider: 'vimeo' | 'gdrive' }
  | { kind: 'video'; src: string }
  | { kind: 'unsupported'; src: string }

export function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL((rawUrl || '').trim())
    const host = url.hostname.replace(/^www\./, '').toLowerCase()
    const parts = url.pathname.split('/').filter(Boolean)

    if (host === 'youtu.be') {
      return parts[0] || null
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (parts[0] === 'watch') {
        return url.searchParams.get('v')
      }
      if (parts[0] === 'embed' || parts[0] === 'shorts' || parts[0] === 'live') {
        return parts[1] || null
      }
    }
  } catch {
    return null
  }
  return null
}

export function getYouTubeThumbnailUrl(rawUrl: string): string | null {
  const ytId = extractYouTubeId(rawUrl)
  return ytId ? `https://i.ytimg.com/vi/${encodeURIComponent(ytId)}/hqdefault.jpg` : null
}

function extractVimeoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'vimeo.com' && host !== 'player.vimeo.com') return null
  const parts = url.pathname.split('/').filter(Boolean)
  const numeric = [...parts].reverse().find(seg => /^\d+$/.test(seg))
  return numeric || null
}

function extractGoogleDriveFileId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, '').toLowerCase()
  if (host !== 'drive.google.com') return null
  const match = url.pathname.match(/\/file\/d\/([^/]+)/)
  return match ? match[1] : url.searchParams.get('id')
}

export function isDirectVideoUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL((rawUrl || '').trim())
    const host = parsed.hostname.toLowerCase()
    const lowerPath = parsed.pathname.toLowerCase()
    return (
      /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i.test(lowerPath) ||
      host.endsWith('.r2.dev') ||
      host.endsWith('.r2.cloudflarestorage.com') ||
      (host.includes('cloudinary.com') && lowerPath.includes('/video/'))
    )
  } catch {
    return false
  }
}

export function resolveVideoPreviewSource(rawUrl: string): VideoPreviewSource {
  const trimmed = (rawUrl || '').trim()
  if (!trimmed) {
    return { kind: 'unsupported', src: '' }
  }

  const ytId = extractYouTubeId(trimmed)
  if (ytId) {
    return {
      kind: 'youtube',
      videoId: ytId,
      src: `https://www.youtube-nocookie.com/embed/${encodeURIComponent(ytId)}?autoplay=1&rel=0&iv_load_policy=3&playsinline=1`,
    }
  }

  try {
    const parsed = new URL(trimmed)

    const vimeoId = extractVimeoId(parsed)
    if (vimeoId) {
      return {
        kind: 'iframe',
        provider: 'vimeo',
        src: `https://player.vimeo.com/video/${encodeURIComponent(vimeoId)}?autoplay=1`,
      }
    }

    const driveId = extractGoogleDriveFileId(parsed)
    if (driveId) {
      return {
        kind: 'iframe',
        provider: 'gdrive',
        src: `https://drive.google.com/file/d/${encodeURIComponent(driveId)}/preview`,
      }
    }

    if (isDirectVideoUrl(trimmed)) {
      return { kind: 'video', src: trimmed }
    }
  } catch {
    // Non-URL string fallback
  }

  return { kind: 'unsupported', src: trimmed }
}
