import { type ReactNode, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowUpRight,
  Calendar,
  CheckCircle2,
  MoveRight,
  Play,
  ShieldCheck,
  Star,
  Trophy,
  UsersRound,
} from 'lucide-react'
import { HeroSculptureGuarantee } from './HeroSculptureGuarantee'
import '../styles/hero-preview.css'

type OptionId = 'a' | 'b' | 'c'

const GYM_PHOTO_URL = '/assets/comm-gym-circle.jpg'

const OPTION_META: Record<OptionId, { short: string; label: string; summary: string }> = {
  a: {
    short: 'Option A',
    label: 'Showcase Card',
    summary: 'Classic headline + interactive Communication Gym card replacing right sculpture',
  },
  b: {
    short: 'Option B',
    label: 'Sculpture + CTA',
    summary: 'Keeps 3D sculpture, promotes Communication Gym as primary CTA + mini Bento card',
  },
  c: {
    short: 'Option C',
    label: 'Full Takeover',
    summary: 'Makes Communication Gym the flagship Hero headline with live session photo stage',
  },
}

function readInitialOption(): OptionId {
  if (typeof window === 'undefined') return 'a'
  const raw = new URLSearchParams(window.location.search).get('option')?.toLowerCase()
  if (raw === 'a' || raw === 'b' || raw === 'c') return raw
  return 'a'
}

interface HeroGymVariantsPreviewProps {
  header: ReactNode
  avatars: string[]
  pillars: ReadonlyArray<{
    icon: React.ComponentType<{ size?: number; strokeWidth?: number }>
    title: string
    sub: string
  }>
  ratingScore: string
  ratingScale: string
  studentCount: string
  onJoinGym: () => void
  onOpenHowItWorks: () => void
  onSwitchToDesigns?: () => void
}

function HeroUnderline() {
  return (
    <svg className="hp-h1-underline" viewBox="0 0 280 18" fill="none" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="hpUnderlineGrad" x1="0" y1="0" x2="280" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38bdf8" />
          <stop offset="55%" stopColor="#0ea5e9" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path d="M4 12.5C82 4 186 3 274 10.5" stroke="url(#hpUnderlineGrad)" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

function PreviewTrustBar({
  avatars,
  pillars,
  ratingScore,
  ratingScale,
  studentCount,
}: Pick<HeroGymVariantsPreviewProps, 'avatars' | 'pillars' | 'ratingScore' | 'ratingScale' | 'studentCount'>) {
  return (
    <div className="hp-trust-bar">
      <div className="hp-trust-group">
        {pillars.map((pillar, i) => {
          const Icon = pillar.icon
          return (
            <div key={pillar.title} className="hp-trust-group">
              {i > 0 && <span className="hp-trust-sep" aria-hidden="true" />}
              <div className="hp-trust-item">
                <Icon size={20} strokeWidth={1.7} />
                <div>
                  <strong>{pillar.title}</strong>
                  <small>{pillar.sub}</small>
                </div>
              </div>
            </div>
          )
        })}
      </div>

      <span className="hp-trust-sep" aria-hidden="true" />

      <div className="hp-trust-group">
        <div className="hp-trust-item">
          <ShieldCheck size={20} strokeWidth={1.8} />
          <div>
            <strong>15% Confidence Guarantee</strong>
            <small>Fee refund within 15 days</small>
          </div>
        </div>
      </div>

      <span className="hp-trust-sep" aria-hidden="true" />

      <div className="hp-trust-group">
        <div>
          <strong style={{ fontSize: 15, fontWeight: 900, color: '#071d46' }}>
            {ratingScore}
            <span style={{ fontSize: 12, fontWeight: 700, color: '#546e8b' }}> {ratingScale}</span>
          </strong>
          <div className="hp-stars" aria-hidden="true">
            {Array.from({ length: 5 }).map((_, idx) => (
              <Star key={idx} size={13} fill="#df9b26" color="#df9b26" strokeWidth={1.4} />
            ))}
          </div>
        </div>
        <div className="hp-avatars">
          {avatars.slice(0, 4).map((src, i) => (
            <img key={`${src}-${i}`} src={src} alt="" loading="lazy" />
          ))}
        </div>
        <div className="hp-trust-item">
          <div>
            <strong>{studentCount}</strong>
            <small>Happy Students</small>
          </div>
        </div>
      </div>
    </div>
  )
}

export function HeroGymVariantsPreview({
  header,
  avatars,
  pillars,
  ratingScore,
  ratingScale,
  studentCount,
  onJoinGym,
  onOpenHowItWorks,
  onSwitchToDesigns,
}: HeroGymVariantsPreviewProps) {
  const [option, setOption] = useState<OptionId>(readInitialOption)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.delete('design')
    url.searchParams.set('option', option)
    window.history.replaceState({}, '', url.toString())
  }, [option])

  return (
    <div className="hp-root">
      {header}

      <main className="hp-hero-stage">
        <div className="hp-shell">
          <div className="hp-option-badge">
            <span className="hp-live-dot" aria-hidden="true" />
            <span>
              <strong>{OPTION_META[option].short} — {OPTION_META[option].label}:</strong>{' '}
              {OPTION_META[option].summary}
            </span>
          </div>

          {/* ============ OPTION A ============ */}
          {option === 'a' && (
            <div className="hp-grid-a">
              <div>
                <p className="hp-eyebrow">THE COMMUNICATION SKILLS ACADEMY</p>
                <h1 className="hp-h1">
                  Speak Confidently.
                  <br />
                  Communicate
                  <br />
                  <span className="hp-h1-accent">
                    Professionally.
                    <HeroUnderline />
                  </span>
                </h1>
                <p className="hp-desc">
                  VERBORA helps you build essential communication skills with practical learning,
                  expert guidance, and the confidence to express yourself.
                </p>
                <div className="hp-btn-row">
                  <button type="button" className="hp-btn-primary" onClick={onJoinGym}>
                    <span>Join Communication Gym</span>
                    <ArrowUpRight size={16} />
                  </button>
                  <button type="button" className="hp-btn-secondary" onClick={onOpenHowItWorks}>
                    <Play size={14} fill="currentColor" strokeWidth={1.8} />
                    <span>How It Works</span>
                  </button>
                </div>
              </div>

              <div className="hp-a-card-wrap">
                <div className="hp-a-card">
                  <div className="hp-a-photo-box">
                    <img
                      src={GYM_PHOTO_URL}
                      alt="VERBORA Communication Gym live speaking practice session"
                    />
                    <span className="hp-a-photo-badge">
                      <span className="hp-live-dot" aria-hidden="true" />
                      <span>Founding Batch Open</span>
                    </span>
                  </div>

                  <div className="hp-a-card-head">
                    <div>
                      <h2>
                        Communication <span>Gym</span>
                      </h2>
                      <p>Speak. Debate. Role-play. Grow.</p>
                    </div>
                    <div className="hp-a-price-chip">
                      <strong>₹1,999</strong>
                      <small>/ month</small>
                    </div>
                  </div>

                  <div className="hp-a-stats">
                    <div className="hp-a-stat">
                      <UsersRound size={17} />
                      <div>
                        <strong>6–8 Members</strong>
                        <small>Per batch</small>
                      </div>
                    </div>
                    <div className="hp-a-stat">
                      <Calendar size={17} />
                      <div>
                        <strong>3 Days/Week</strong>
                        <small>Live sessions</small>
                      </div>
                    </div>
                    <div className="hp-a-stat">
                      <Star size={17} />
                      <div>
                        <strong>Interactive</strong>
                        <small>Real practice</small>
                      </div>
                    </div>
                  </div>

                  <div className="hp-a-tags">
                    <span>Group Discussions</span>
                    <span>Debates &amp; Role Plays</span>
                    <span>Extempore Speaking</span>
                    <span>Storytelling</span>
                  </div>

                  <div className="hp-a-footer-row">
                    <button type="button" className="hp-btn-primary hp-a-cta" onClick={onJoinGym}>
                      <span>Reserve Your Seat (Limited to 8)</span>
                      <MoveRight size={16} />
                    </button>
                  </div>
                </div>

                <div className="hp-guarantee-ribbon">
                  <ShieldCheck size={16} />
                  <span>Our Confidence Guarantee: Get 15% Course Fee Refund within 15 days</span>
                </div>
              </div>
            </div>
          )}

          {/* ============ OPTION B ============ */}
          {option === 'b' && (
            <div className="hp-grid-b">
              <div>
                <p className="hp-eyebrow">THE COMMUNICATION SKILLS ACADEMY</p>
                <h1 className="hp-h1">
                  Speak Confidently.
                  <br />
                  Communicate
                  <br />
                  <span className="hp-h1-accent">
                    Professionally.
                    <HeroUnderline />
                  </span>
                </h1>
                <p className="hp-desc">
                  VERBORA helps you build essential communication skills with practical learning,
                  expert guidance, and the confidence to express yourself.
                </p>

                <div className="hp-btn-row">
                  <button type="button" className="hp-btn-primary" onClick={onJoinGym}>
                    <span>Join Communication Gym</span>
                    <ArrowUpRight size={16} />
                  </button>
                  <button type="button" className="hp-btn-secondary" onClick={onOpenHowItWorks}>
                    <Play size={14} fill="currentColor" strokeWidth={1.8} />
                    <span>How It Works</span>
                  </button>
                </div>

                <button type="button" className="hp-b-mini-card" onClick={onJoinGym}>
                  <div className="hp-b-thumb">
                    <img src={GYM_PHOTO_URL} alt="" />
                  </div>
                  <div className="hp-b-mini-copy">
                    <span className="hp-b-mini-kicker">
                      <span className="hp-live-dot" aria-hidden="true" />
                      Founding Batch Open
                    </span>
                    <strong>VERBORA Communication Gym</strong>
                    <small>3 Days/Week · 6–8 Members · Live Debates</small>
                  </div>
                  <div className="hp-b-mini-price">
                    <strong>₹1,999</strong>
                    <span>/month →</span>
                  </div>
                </button>

                <Link to="/contest" className="hp-b-contest-note">
                  <Trophy size={15} />
                  <span>Also live: Join the VERBORA Speaking Contest →</span>
                </Link>
              </div>

              <HeroSculptureGuarantee />
            </div>
          )}

          {/* ============ OPTION C ============ */}
          {option === 'c' && (
            <div className="hp-grid-c">
              <div>
                <span className="hp-live-pill">
                  <span className="hp-live-dot" aria-hidden="true" />
                  <span>VERBORA · FOUNDING BATCH OPEN</span>
                </span>
                <h1 className="hp-h1">
                  Communication{' '}
                  <span className="hp-h1-accent">
                    Gym
                    <HeroUnderline />
                  </span>
                </h1>
                <p className="hp-c-tagline">Speak. Debate. Role-play. Grow.</p>
                <p className="hp-desc">
                  A practical speaking community where you build fluency, confidence, and public-speaking
                  skills through real conversations, interactive drills, and consistent live practice.
                </p>

                <div className="hp-c-points">
                  <span className="hp-c-point">
                    <CheckCircle2 size={16} />
                    <span>Only 6–8 members per batch</span>
                  </span>
                  <span className="hp-c-point">
                    <CheckCircle2 size={16} />
                    <span>3 live interactive days every week</span>
                  </span>
                  <span className="hp-c-point">
                    <CheckCircle2 size={16} />
                    <span>Debates, role plays &amp; extempore</span>
                  </span>
                </div>

                <div className="hp-btn-row">
                  <button type="button" className="hp-btn-primary" onClick={onJoinGym}>
                    <span>Join Founding Batch — ₹1,999/mo</span>
                    <MoveRight size={16} />
                  </button>
                  <a href="/#courses" className="hp-btn-secondary">
                    <span>Explore Courses</span>
                    <ArrowUpRight size={15} />
                  </a>
                </div>
              </div>

              <div className="hp-c-visual">
                <div className="hp-c-float-chip hp-c-chip-top">
                  <UsersRound size={18} />
                  <div>
                    <strong>6–8 Members</strong>
                    <small>Small focused batch</small>
                  </div>
                </div>

                <div className="hp-c-float-chip hp-c-chip-right">
                  <Calendar size={18} />
                  <div>
                    <strong>3 Days / Week</strong>
                    <small>Consistent speaking drills</small>
                  </div>
                </div>

                <div className="hp-c-photo-frame">
                  <img
                    src={GYM_PHOTO_URL}
                    alt="VERBORA Communication Gym live group speaking practice session"
                  />
                  <div className="hp-c-photo-scrim" aria-hidden="true" />
                  <div className="hp-c-photo-caption">
                    <div>
                      <strong>Founding Membership</strong>
                      <span>A Practical Speaking Community for Life</span>
                    </div>
                    <strong style={{ fontSize: 22 }}>₹1,999/mo</strong>
                  </div>
                </div>

                <div className="hp-c-float-chip hp-c-chip-bottom">
                  <ShieldCheck size={18} />
                  <div>
                    <strong>15% Confidence Guarantee</strong>
                    <small>Refund within 15 days</small>
                  </div>
                </div>
              </div>
            </div>
          )}

          <PreviewTrustBar
            avatars={avatars}
            pillars={pillars}
            ratingScore={ratingScore}
            ratingScale={ratingScale}
            studentCount={studentCount}
          />
        </div>
      </main>

      {/* Bottom Floating A / B / C Switcher Dock */}
      <nav className="hp-switcher-dock" aria-label="Hero option switcher">
        {(['a', 'b', 'c'] as OptionId[]).map(id => (
          <button
            key={id}
            type="button"
            className={`hp-switcher-btn ${option === id ? 'is-active' : ''}`}
            aria-pressed={option === id}
            onClick={() => setOption(id)}
          >
            <span>{OPTION_META[id].short}</span>
            <span className="hp-sw-label">· {OPTION_META[id].label}</span>
          </button>
        ))}
        {onSwitchToDesigns && (
          <button
            type="button"
            className="hp-switcher-btn"
            onClick={onSwitchToDesigns}
          >
            <span>#1–#8</span>
            <span className="hp-sw-label">· Static</span>
          </button>
        )}
        <Link to="/" className="hp-switcher-back">
          <ArrowLeft size={13} />
          <span>Home</span>
        </Link>
      </nav>
    </div>
  )
}
