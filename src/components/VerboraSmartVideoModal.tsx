import { useEffect, useMemo, useRef, useState } from 'react'
import Plyr from 'plyr'
import 'plyr/dist/plyr.css'
import { ExternalLink, Film, GraduationCap, MoveRight, Play, RotateCcw, Sparkles, X } from 'lucide-react'
import { getYouTubeThumbnailUrl, isDirectVideoUrl, resolveVideoPreviewSource } from '../lib/videoEmbed'

export interface VerboraVideoThumbnailProps {
  title: string
  link: string
  subtitle?: string | null
  compact?: boolean
  onPlay: () => void
}

/**
 * Zero-YouTube-iframe facade card: displays a custom VERBORA branded thumbnail
 * until the student/admin explicitly clicks Play.
 */
export function VerboraVideoThumbnail({
  title,
  link,
  subtitle,
  compact = false,
  onPlay,
}: VerboraVideoThumbnailProps) {
  const thumbUrl = useMemo(() => getYouTubeThumbnailUrl(link), [link])
  const isNativeVideo = useMemo(() => !thumbUrl && isDirectVideoUrl(link), [thumbUrl, link])
  const [imgFailed, setImgFailed] = useState(false)
  const [videoThumbFailed, setVideoThumbFailed] = useState(false)

  return (
    <button
      type="button"
      className={`verbora-facade-thumb ${compact ? 'is-compact' : ''}`}
      onClick={onPlay}
      aria-label={`Play ${title}`}
    >
      {thumbUrl && !imgFailed ? (
        <img
          src={thumbUrl}
          alt={title}
          className="verbora-facade-thumb-img"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      ) : isNativeVideo && !videoThumbFailed ? (
        <video
          src={`${link}#t=0.5`}
          muted
          playsInline
          preload="metadata"
          className="verbora-facade-thumb-img"
          onError={() => setVideoThumbFailed(true)}
        />
      ) : (
        <div className="verbora-facade-thumb-fallback">
          <Film size={compact ? 18 : 26} />
        </div>
      )}

      <div className="verbora-facade-thumb-scrim" />

      <div className="verbora-facade-brand-pill">
        <img
          src="/assets/verbora-symbol-nav.png"
          alt=""
          aria-hidden="true"
          width={14}
          height={14}
        />
        <span>VERBORA</span>
      </div>

      <span className="verbora-facade-play-circle" aria-hidden="true">
        <Play size={compact ? 15 : 22} fill="currentColor" />
      </span>

      {!compact && (
        <div className="verbora-facade-caption">
          <strong>{title}</strong>
          {subtitle && <span>{subtitle}</span>}
        </div>
      )}
    </button>
  )
}

export interface VerboraSmartVideoModalProps {
  open: boolean
  title: string
  link: string
  courseBadge?: string | null
  onClose: () => void
}

/**
 * Custom VERBORA-branded video modal powered by Plyr:
 * 1. Opens branded container on user click
 * 2. Lazy-loads Plyr with privacy-enhanced YouTube (controls=0 -> custom UI, no hover branding) or HTML5 video
 * 3. Detects playback completion and swaps to VERBORA Course Enrolment CTA
 */
export function VerboraSmartVideoModal({
  open,
  title,
  link,
  courseBadge,
  onClose,
}: VerboraSmartVideoModalProps) {
  const previewSource = useMemo(() => resolveVideoPreviewSource(link), [link])
  const playerHostRef = useRef<HTMLDivElement | null>(null)
  const plyrRef = useRef<Plyr | null>(null)

  const [isLoadingPlayer, setIsLoadingPlayer] = useState(true)
  const [hasStartedPlaying, setHasStartedPlaying] = useState(false)
  const [isPaused, setIsPaused] = useState(false)
  const [hasEnded, setHasEnded] = useState(false)

  const supportsPlyr =
    previewSource.kind === 'youtube' ||
    previewSource.kind === 'video' ||
    (previewSource.kind === 'iframe' && previewSource.provider === 'vimeo')

  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  useEffect(() => {
    setHasEnded(false)
    setHasStartedPlaying(false)
    setIsPaused(false)
    setIsLoadingPlayer(supportsPlyr)
  }, [open, link, supportsPlyr])

  useEffect(() => {
    if (!open || !supportsPlyr) return
    const host = playerHostRef.current
    if (!host) return

    let disposed = false
    host.innerHTML = ''

    let targetEl: HTMLElement
    if (previewSource.kind === 'youtube') {
      const div = document.createElement('div')
      div.dataset.plyrProvider = 'youtube'
      div.dataset.plyrEmbedId = previewSource.videoId
      targetEl = div
    } else if (previewSource.kind === 'iframe' && previewSource.provider === 'vimeo') {
      const div = document.createElement('div')
      div.dataset.plyrProvider = 'vimeo'
      div.dataset.plyrEmbedId = previewSource.src
      targetEl = div
    } else {
      const videoEl = document.createElement('video')
      videoEl.src = previewSource.src
      videoEl.playsInline = true
      videoEl.controls = true
      videoEl.setAttribute('controlsList', 'nodownload')
      targetEl = videoEl
    }

    host.appendChild(targetEl)

    const isEmbedProvider = previewSource.kind === 'youtube' || previewSource.kind === 'iframe'
    const player = new Plyr(targetEl, {
      autoplay: true,
      ...(isEmbedProvider ? { ratio: '16:9' } : {}),
      clickToPlay: true,
      hideControls: true,
      resetOnEnd: false,
      controls: [
        'play-large',
        'play',
        'progress',
        'current-time',
        'duration',
        'mute',
        'volume',
        'settings',
        'fullscreen',
      ],
      settings: ['speed'],
      speed: { selected: 1, options: [0.75, 1, 1.25, 1.5, 2] },
      youtube: {
        noCookie: true,
        rel: 0,
        showinfo: 0,
        iv_load_policy: 3,
        modestbranding: 1,
        playsinline: 1,
      },
      vimeo: {
        byline: false,
        portrait: false,
        title: false,
        transparent: false,
      },
    })

    plyrRef.current = player

    player.on('ready', () => {
      if (disposed) return
      try {
        void player.play()
      } catch {}
    })

    player.on('playing', () => {
      if (!disposed) {
        setIsLoadingPlayer(false)
        setHasStartedPlaying(true)
        setIsPaused(false)
        setHasEnded(false)
      }
    })

    player.on('pause', () => {
      if (!disposed && !player.ended) {
        setIsPaused(true)
      }
    })

    player.on('ended', () => {
      if (!disposed) {
        setIsPaused(false)
        setHasEnded(true)
      }
    })

    player.on('statechange', (event: any) => {
      if (disposed) return
      const code = event?.detail?.code
      if (code === 0) {
        setIsPaused(false)
        setHasEnded(true)
      } else if (code === 1) {
        setIsLoadingPlayer(false)
        setHasStartedPlaying(true)
        setIsPaused(false)
        setHasEnded(false)
      } else if (code === 2) {
        setIsPaused(true)
      }
    })

    // Safety fallback in case 'ready' takes long on throttled networks
    const fallbackTimer = window.setTimeout(() => {
      if (!disposed) setIsLoadingPlayer(false)
    }, 3500)

    return () => {
      disposed = true
      window.clearTimeout(fallbackTimer)
      try {
        player.destroy()
      } catch {}
      plyrRef.current = null
      host.innerHTML = ''
    }
  }, [open, previewSource, supportsPlyr])

  if (!open) return null

  const handleResume = () => {
    setIsPaused(false)
    if (plyrRef.current) {
      try {
        void plyrRef.current.play()
      } catch {}
    }
  }

  const handleReplay = () => {
    setHasEnded(false)
    setIsPaused(false)
    if (plyrRef.current) {
      try {
        plyrRef.current.restart()
        void plyrRef.current.play()
      } catch {}
    }
  }

  return (
    <div
      className="portal-video-preview-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="portal-video-preview-modal verbora-branded-modal"
        role="dialog"
        aria-modal="true"
        aria-label={`VERBORA Video Player: ${title}`}
      >
        {/* VERBORA Branded Header */}
        <div className="verbora-modal-brand-header">
          <div className="verbora-modal-brand-left">
            <div className="verbora-modal-logo-badge">
              <img
                src="/assets/verbora-symbol-nav.png"
                alt=""
                aria-hidden="true"
                width={22}
                height={22}
              />
              <img
                src="/assets/verbora-wordmark-nav.png"
                alt="VERBORA"
                height={15}
                style={{ width: 'auto' }}
              />
            </div>

            <div className="verbora-modal-title-block">
              <h3 className="verbora-modal-video-title">{title}</h3>
              <div className="verbora-modal-badges-row">
                {courseBadge ? (
                  <span className="verbora-modal-course-chip">{courseBadge}</span>
                ) : (
                  <span className="verbora-modal-course-chip is-muted">Portal Video</span>
                )}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="verbora-modal-close-btn"
            onClick={onClose}
            aria-label="Close video player"
          >
            <X size={18} />
          </button>
        </div>

        {/* Branded Player Stage */}
        <div
          className={`portal-video-preview-stage verbora-plyr-stage ${
            previewSource.kind === 'video' ? 'is-native-video' : ''
          }`}
        >
          {supportsPlyr ? (
            <>
              <div ref={playerHostRef} className="verbora-plyr-host" />
              {isLoadingPlayer && (
                <div className="verbora-player-loading-overlay">
                  <div className="verbora-player-spinner" />
                  <span>Loading VERBORA Lesson...</span>
                </div>
              )}

              {hasStartedPlaying && isPaused && !hasEnded && !isLoadingPlayer && (
                <div
                  className="verbora-pause-overlay"
                  onClick={handleResume}
                  role="button"
                  tabIndex={0}
                  onKeyDown={e => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      handleResume()
                    }
                  }}
                  aria-label="Resume video playback"
                >
                  <div className="verbora-pause-pill">
                    <Play size={22} fill="currentColor" />
                    <span>Resume Lesson</span>
                  </div>
                </div>
              )}
            </>
          ) : previewSource.kind === 'iframe' ? (
            <iframe
              src={previewSource.src}
              title={title}
              className="portal-video-preview-frame"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
            />
          ) : (
            <div className="portal-video-preview-fallback">
              <Film size={28} color="#94a3b8" />
              <p>Inline playback is not supported for this link format.</p>
              <a
                href={link}
                target="_blank"
                rel="noopener noreferrer"
                className="portal-map-btn"
                style={{ textDecoration: 'none' }}
              >
                <span>Open Video Link</span>
                <ExternalLink size={14} />
              </a>
            </div>
          )}

          {/* Custom VERBORA End-of-Video Course Enrolment CTA (replaces YouTube recommendations) */}
          {hasEnded && (
            <div className="verbora-end-cta-overlay">
              <div className="verbora-end-cta-card">
                <div className="verbora-end-cta-kicker">
                  <Sparkles size={14} />
                  <span>Lesson Completed</span>
                </div>
                <h4 className="verbora-end-cta-heading">
                  Ready to Master Fluent English with VERBORA?
                </h4>
                <p className="verbora-end-cta-copy">
                  Join live 1-on-1 speaking practice, real-time coach feedback, and structured fluency cohorts.
                </p>

                <div className="verbora-end-cta-actions">
                  <a
                    href="/contact"
                    className="verbora-end-cta-primary"
                  >
                    <GraduationCap size={16} />
                    <span>Enrol / Book Free Demo</span>
                    <MoveRight size={15} />
                  </a>

                  <a
                    href="/courses"
                    className="verbora-end-cta-secondary"
                  >
                    <span>Explore Courses</span>
                  </a>

                  <button
                    type="button"
                    className="verbora-end-cta-replay"
                    onClick={handleReplay}
                  >
                    <RotateCcw size={14} />
                    <span>Replay Lesson</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* VERBORA Branded Footer Bar */}
        <div className="verbora-modal-brand-footer">
          <div className="verbora-modal-footer-copy">
            <span>VERBORA Learning Player</span>
            <span className="verbora-footer-dot">•</span>
            <span>Interactive Spoken English &amp; Communication Coaching</span>
          </div>

          <div className="verbora-modal-footer-actions">
            {supportsPlyr && !hasEnded && (
              <button
                type="button"
                className="verbora-footer-cta-pill"
                onClick={() => setHasEnded(true)}
                title="Preview end-of-video Enrolment CTA screen"
              >
                <Sparkles size={12} />
                <span>Preview End CTA</span>
              </button>
            )}
            <a
              href="/contact"
              className="verbora-footer-enrol-link"
            >
              <span>Enrol Now</span>
              <MoveRight size={13} />
            </a>
          </div>
        </div>
      </div>
    </div>
  )
}
