import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowUp,
  Calendar,
  CheckCircle2,
  MessageSquareText,
  Mic2,
  MoveRight,
  Pause,
  Play,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UsersRound,
} from 'lucide-react'
import '../styles/hero-motion.css'

const PROMPT_TEXT = 'how to speak english fluently?'
const GYM_PHOTO_URL =
  'https://res.cloudinary.com/mtjv4nu9/image/upload/v1796043940/WhatsApp_Image_2026-11-30_at_1.49.45_PM.jpg'

interface SceneDef {
  id: number
  label: string
  durationMs: number
}

const MYTHS = [
  'Memorize 500 grammar rules',
  'Watch endless YouTube tips',
  'Practice alone in front of a mirror',
]

const WAVE_HEIGHTS = [24, 42, 30, 50, 38, 52, 32, 46, 26, 40, 22]

interface HeroMotionStoryProps {
  header?: ReactNode
  trustBar?: ReactNode
  onJoinGym: () => void
  onOpenHowItWorks?: () => void
  /** 'preview' shows /hero-motion scrubber controls & loops; 'hero' is the native non-video live homepage hero */
  mode?: 'preview' | 'hero'
}

const PREVIEW_SCENES: SceneDef[] = [
  { id: 0, label: 'The Question', durationMs: 3600 },
  { id: 1, label: 'The Myth', durationMs: 3400 },
  { id: 2, label: 'The Answer', durationMs: 3000 },
  { id: 3, label: 'Inside the Gym', durationMs: 3600 },
  { id: 4, label: 'Join Now', durationMs: 5200 },
]

const HERO_SCENES: SceneDef[] = [
  { id: 0, label: 'The Question', durationMs: 2550 },
  { id: 1, label: 'The Myth', durationMs: 2350 },
  { id: 2, label: 'The Answer', durationMs: 1850 },
  { id: 3, label: 'Inside the Gym', durationMs: 2250 },
  { id: 4, label: 'Join Now', durationMs: 9999999 },
]

export function HeroMotionStory({
  header,
  trustBar,
  onJoinGym,
  onOpenHowItWorks,
  mode = 'preview',
}: HeroMotionStoryProps) {
  const isHeroMode = mode === 'hero'
  const scenes = isHeroMode ? HERO_SCENES : PREVIEW_SCENES

  const [scene, setScene] = useState(0)
  const [paused, setPaused] = useState(false)
  const [elapsed, setElapsed] = useState(0)
  const [typedCount, setTypedCount] = useState(0)
  const [sendState, setSendState] = useState<'idle' | 'ready' | 'clicked'>('idle')
  const [crossedMyths, setCrossedMyths] = useState(false)
  const rafRef = useRef<number | null>(null)
  const lastTsRef = useRef<number | null>(null)

  // Respect prefers-reduced-motion: show the clean final hero frame immediately
  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      setScene(4)
      setPaused(true)
      setElapsed(scenes[4].durationMs)
    }
  }, [scenes])

  // Drive smooth frame-accurate scene timer + progress bar
  useEffect(() => {
    if (paused) {
      lastTsRef.current = null
      return
    }
    // In native hero mode, rest permanently on Scene 5 once settled
    if (isHeroMode && scene === 4) {
      lastTsRef.current = null
      return
    }

    const duration = scenes[scene].durationMs

    const tick = (ts: number) => {
      if (lastTsRef.current == null) {
        lastTsRef.current = ts
      }
      const delta = ts - lastTsRef.current
      lastTsRef.current = ts

      setElapsed(prev => {
        const next = prev + delta
        if (next >= duration) {
          lastTsRef.current = null
          if (isHeroMode && scene === 3) {
            setScene(4)
            return 0
          }
          setScene(cur => (cur + 1) % scenes.length)
          return 0
        }
        return next
      })

      rafRef.current = window.requestAnimationFrame(tick)
    }

    rafRef.current = window.requestAnimationFrame(tick)
    return () => {
      if (rafRef.current != null) window.cancelAnimationFrame(rafRef.current)
    }
  }, [paused, scene, isHeroMode, scenes])

  // Scene 1: typing + send click choreography
  useEffect(() => {
    if (scene !== 0) return
    const msPerChar = isHeroMode ? 52 : 72
    const startDelay = isHeroMode ? 140 : 260
    const clickAt = isHeroMode ? 1900 : 2750
    const chars = Math.min(
      PROMPT_TEXT.length,
      Math.floor(Math.max(0, (elapsed - startDelay) / msPerChar))
    )
    setTypedCount(chars)
    if (elapsed > clickAt) setSendState('clicked')
    else if (chars >= PROMPT_TEXT.length) setSendState('ready')
    else setSendState('idle')
  }, [elapsed, scene, isHeroMode])

  // Scene 2: strikethrough trigger after cards pop in
  useEffect(() => {
    if (scene !== 1) {
      setCrossedMyths(false)
      return
    }
    setCrossedMyths(elapsed >= (isHeroMode ? 820 : 1150))
  }, [elapsed, scene, isHeroMode])

  const jumpTo = (index: number) => {
    lastTsRef.current = null
    setScene(index)
    setElapsed(0)
  }

  const replay = () => {
    lastTsRef.current = null
    setScene(0)
    setElapsed(0)
    setPaused(false)
  }

  const activeDuration = scenes[scene].durationMs
  const activeProgress = Math.max(0, Math.min(100, (elapsed / activeDuration) * 100))

  const RootTag = isHeroMode ? 'section' : 'div'
  const StageTag = isHeroMode ? 'div' : 'main'

  return (
    <RootTag
      id={isHeroMode ? 'home' : undefined}
      className={`hm-root ${isHeroMode ? 'is-hero-mode' : 'is-preview-mode'}`}
      aria-label={isHeroMode ? 'VERBORA Communication Gym Hero' : undefined}
    >
      <div className="hm-orb hm-orb-1" aria-hidden="true" />
      <div className="hm-orb hm-orb-2" aria-hidden="true" />
      <div className="hm-grid-bg" aria-hidden="true" />

      {!isHeroMode && header}

      <StageTag
        className="hm-stage"
        onClick={isHeroMode && scene < 4 ? () => jumpTo(4) : undefined}
      >
        {/* ============ SCENE 1: THE QUESTION ============ */}
        {scene === 0 && (
          <div key="scene-0" className="hm-scene-wrap">
            <p className="hm-s1-label">Every learner starts with the same question…</p>
            <div className={`hm-chat-shell ${sendState === 'clicked' ? 'is-sent' : ''}`}>
              <span className="hm-chat-icon" aria-hidden="true">
                <MessageSquareText size={24} />
              </span>
              <div className="hm-chat-text" aria-label={PROMPT_TEXT}>
                <span>{PROMPT_TEXT.slice(0, typedCount)}</span>
                <span className="hm-caret" aria-hidden="true" />
              </div>
              <div
                className={`hm-send-btn ${sendState === 'ready' || sendState === 'clicked' ? 'is-ready' : ''} ${sendState === 'clicked' ? 'is-clicked' : ''}`}
                aria-hidden="true"
              >
                {sendState === 'clicked' && <span className="hm-send-ripple" />}
                <ArrowUp size={22} strokeWidth={2.6} />
              </div>
            </div>
            <div className="hm-s1-hint">
              <Sparkles size={14} />
              <span>
                {isHeroMode
                  ? 'Here’s what actually builds fluent speaking'
                  : 'Watch what actually builds fluent speaking'}
              </span>
            </div>
          </div>
        )}

        {/* ============ SCENE 2: THE MYTH BREAKS ============ */}
        {scene === 1 && (
          <div key="scene-1" className="hm-scene-wrap">
            <div className="hm-user-bubble">
              <MessageSquareText size={16} />
              <span>“{PROMPT_TEXT}”</span>
            </div>

            <div className="hm-myth-list">
              {MYTHS.map((myth, idx) => (
                <div
                  key={myth}
                  className={`hm-myth-card ${crossedMyths ? 'is-crossed' : ''}`}
                  style={{ '--d': `${idx * 0.22}s` } as React.CSSProperties}
                >
                  <span className="hm-myth-x" aria-hidden="true">✕</span>
                  <span>{myth}</span>
                  <span className="hm-myth-strike" aria-hidden="true" />
                </div>
              ))}
            </div>

            <p
              className="hm-s2-punch"
              style={isHeroMode ? ({ animationDelay: '0.95s' } as React.CSSProperties) : undefined}
            >
              You don&apos;t need <span>more theory.</span>
            </p>
          </div>
        )}

        {/* ============ SCENE 3: THE REAL ANSWER ============ */}
        {scene === 2 && (
          <div key="scene-2" className="hm-scene-wrap">
            <p className="hm-s3-eyebrow">VERBORA · FOUNDING BATCH</p>
            <h1 className="hm-s3-headline">
              You need a{' '}
              <span className="hm-s3-accent">
                gym
                <svg className="hm-s3-underline" viewBox="0 0 280 20" fill="none" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <linearGradient id="hmLineGrad" x1="0" y1="0" x2="280" y2="0" gradientUnits="userSpaceOnUse">
                      <stop offset="0%" stopColor="#38bdf8" />
                      <stop offset="100%" stopColor="#0284c7" />
                    </linearGradient>
                  </defs>
                  <path d="M4 13.5C84 4 188 3 274 11.5" stroke="url(#hmLineGrad)" strokeWidth="6" strokeLinecap="round" />
                </svg>
              </span>{' '}
              for your voice.
            </h1>

            <div className="hm-wave" aria-hidden="true">
              {WAVE_HEIGHTS.map((h, i) => (
                <span key={i} style={{ '--i': i, '--h': `${h}px` } as React.CSSProperties} />
              ))}
            </div>

            <p className="hm-s3-sub">A real space to speak, hesitate, improve, and grow.</p>
          </div>
        )}

        {/* ============ SCENE 4: INSIDE THE GYM ============ */}
        {scene === 3 && (
          <div key="scene-3" className="hm-scene-wrap">
            <div className="hm-s4-beats">
              <span className="hm-beat-word" style={{ '--d': '0.05s' } as React.CSSProperties}>Speak.</span>
              <span className="hm-beat-word is-accent" style={{ '--d': '0.38s' } as React.CSSProperties}>Debate.</span>
              <span className="hm-beat-word" style={{ '--d': '0.72s' } as React.CSSProperties}>Role-play.</span>
              <span className="hm-beat-word is-accent" style={{ '--d': '1.06s' } as React.CSSProperties}>Grow.</span>
            </div>

            <div className="hm-s4-stage">
              <div className="hm-float-tag hm-tag-tl" style={{ '--d': '0.45s' } as React.CSSProperties}>
                <UsersRound size={16} />
                <span>6–8 Members / Batch</span>
              </div>
              <div className="hm-float-tag hm-tag-tr" style={{ '--d': '0.75s' } as React.CSSProperties}>
                <Calendar size={16} />
                <span>3 Days / Week</span>
              </div>
              <div className="hm-s4-photo">
                <img
                  src={GYM_PHOTO_URL}
                  alt="VERBORA Communication Gym live group speaking practice"
                />
              </div>
              <div className="hm-float-tag hm-tag-bl" style={{ '--d': '1.05s' } as React.CSSProperties}>
                <Mic2 size={16} />
                <span>Extempore &amp; Debates</span>
              </div>
              <div className="hm-float-tag hm-tag-br" style={{ '--d': '1.35s' } as React.CSSProperties}>
                <Sparkles size={16} />
                <span>Live Trainer Feedback</span>
              </div>
            </div>
          </div>
        )}

        {/* ============ SCENE 5: FINAL HERO FRAME ============ */}
        {scene === 4 && (
          <div key="scene-4" className="hm-scene-wrap is-wide">
            <div className="hm-s5-grid">
              <div>
                <p className="hm-s3-eyebrow">Founding Batch Open · Limited Seats</p>
                <h1 className="hm-s5-h1">
                  Communication <span>Gym</span>
                </h1>
                <p className="hm-s5-tagline">Speak. Debate. Role-play. Grow.</p>
                <p className="hm-s5-desc">
                  Stop memorizing rules. Build real-world fluency and confidence inside a focused,
                  judgment-free speaking community.
                </p>

                <div className="hm-s5-checks">
                  <span className="hm-s5-check">
                    <CheckCircle2 size={16} />
                    <span>6–8 Members per batch</span>
                  </span>
                  <span className="hm-s5-check">
                    <CheckCircle2 size={16} />
                    <span>3 Live sessions / week</span>
                  </span>
                  <span className="hm-s5-check">
                    <CheckCircle2 size={16} />
                    <span>Real-time coaching</span>
                  </span>
                </div>

                <div className="hm-s5-actions">
                  <button type="button" className="hm-cta-primary" onClick={onJoinGym}>
                    <span>Join Founding Batch — ₹1,999/mo</span>
                    <MoveRight size={17} />
                  </button>
                  {isHeroMode ? (
                    <a
                      href="#courses"
                      className="hm-cta-secondary"
                      onClick={e => {
                        const target = document.getElementById('courses')
                        if (target) {
                          e.preventDefault()
                          target.scrollIntoView({ behavior: 'smooth', block: 'start' })
                        }
                      }}
                    >
                      <span>Explore Courses</span>
                      <MoveRight size={15} />
                    </a>
                  ) : (
                    <button type="button" className="hm-cta-secondary" onClick={replay}>
                      <RotateCcw size={15} />
                      <span>Replay Story</span>
                    </button>
                  )}
                  {isHeroMode && onOpenHowItWorks && (
                    <button
                      type="button"
                      className="hm-s5-text-link"
                      onClick={onOpenHowItWorks}
                    >
                      How it works
                    </button>
                  )}
                </div>
              </div>

              <div className="hm-s5-card">
                <div className="hm-s5-photo">
                  <img
                    src={GYM_PHOTO_URL}
                    alt="VERBORA Communication Gym live speaking practice session"
                  />
                </div>
                <div className="hm-s5-meta">
                  <div>
                    <strong>₹1,999<span style={{ fontSize: 15, fontWeight: 500, color: '#466280' }}> /mo</span></strong>
                    <small>Founding Membership · 3 Days a week</small>
                  </div>
                  <span className="hm-s5-guarantee">
                    <ShieldCheck size={16} />
                    <span>15% Guarantee</span>
                  </span>
                </div>
              </div>
            </div>

            {trustBar && (
              <div className="hm-s5-trust-wrap">
                {trustBar}
              </div>
            )}
          </div>
        )}
      </StageTag>

      {/* Preview-only playback controls (never rendered on the live homepage hero) */}
      {!isHeroMode && (
        <nav className="hm-dock" aria-label="Story playback controls">
          <button
            type="button"
            className="hm-dock-btn"
            aria-label={paused ? 'Play story' : 'Pause story'}
            onClick={() => setPaused(p => !p)}
          >
            {paused ? <Play size={14} fill="currentColor" /> : <Pause size={14} fill="currentColor" />}
          </button>
          <button
            type="button"
            className="hm-dock-btn"
            aria-label="Replay story"
            onClick={replay}
          >
            <RotateCcw size={14} />
          </button>

          <div className="hm-scene-dots" role="tablist" aria-label="Story scenes">
            {scenes.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={idx === scene}
                aria-label={`Scene ${idx + 1}: ${s.label}`}
                className={`hm-scene-dot ${idx === scene ? 'is-active' : ''}`}
                onClick={() => jumpTo(idx)}
              >
                <span
                  className="hm-scene-dot-fill"
                  style={{
                    width: idx < scene ? '100%' : idx === scene ? `${activeProgress}%` : '0%',
                  }}
                />
              </button>
            ))}
          </div>

          <span className="hm-dock-label">
            {scene + 1}/{scenes.length} · {scenes[scene].label}
          </span>

          <Link to="/" className="hm-dock-back">
            <ArrowLeft size={13} />
            <span>Home</span>
          </Link>
        </nav>
      )}
    </RootTag>
  )
}
