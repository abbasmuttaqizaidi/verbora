import { type ReactNode, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  Check,
  MessageCircle,
  ShieldCheck,
  Users,
} from 'lucide-react'
import './hero-other.css'

type DesignId = '1' | '2' | '3' | '4' | '5' | '6' | '7' | '8'

const GYM_PHOTO_URL =
  'https://res.cloudinary.com/mtjv4nu9/image/upload/v1796043940/WhatsApp_Image_2026-11-30_at_1.49.45_PM.jpg'

const DESIGNS: ReadonlyArray<{ id: DesignId; short: string; label: string }> = [
  { id: '5', short: '5', label: 'Editorial' },
  { id: '6', short: '6', label: 'Weekly Rhythm' },
  { id: '7', short: '7', label: 'Before / After' },
  { id: '8', short: '8', label: 'Luxury Center' },
  { id: '1', short: '1', label: 'Bento' },
  { id: '2', short: '2', label: 'Showcase' },
  { id: '3', short: '3', label: 'Panoramic' },
  { id: '4', short: '4', label: 'Dual-Path' },
]

const STRUCTURED_COURSES = [
  { id: 'spoken-english', name: 'Spoken English & Life Skills' },
  { id: 'business-english', name: 'Business Communication' },
  { id: 'public-speaking', name: 'Public Speaking' },
  { id: 'interview-preparation', name: 'Interview Preparation' },
  { id: 'personality-development', name: 'Personality Development' },
] as const

const EDITORIAL_PILLARS = [
  {
    id: 'speak',
    label: 'Speak',
    summary: 'Break the mental-translation habit through real, unscripted conversations.',
  },
  {
    id: 'debate',
    label: 'Debate',
    summary: 'Organize ideas under pressure and express opinions with calm conviction.',
  },
  {
    id: 'roleplay',
    label: 'Role-play',
    summary: 'Rehearse interviews, workplace meetings, and everyday moments safely.',
  },
  {
    id: 'grow',
    label: 'Grow',
    summary: 'Receive actionable trainer feedback across three live sessions every week.',
  },
] as const

const WEEKLY_RHYTHM = [
  {
    day: 'MON',
    title: 'Group Discussions',
    desc: 'Share perspectives in a supportive 6–8 member circle.',
  },
  {
    day: 'WED',
    title: 'Debates & Role Plays',
    desc: 'Practice real workplace and everyday speaking scenarios.',
  },
  {
    day: 'FRI',
    title: 'Extempore & Feedback',
    desc: 'Think quickly on your feet and sharpen delivery live.',
  },
] as const

const BEFORE_AFTER = {
  before: [
    '“I know English, I just freeze when it is my turn.”',
    '“What if I make a grammar mistake in front of everyone?”',
    '“I stay quiet during meetings and group discussions.”',
  ],
  after: [
    'Form clear thoughts and respond naturally without overthinking.',
    'Speak inside a judgment-free circle where practice replaces fear.',
    'Contribute confidently in meetings, interviews, and daily life.',
  ],
} as const

function readInitialDesign(): DesignId {
  if (typeof window === 'undefined') return '5'
  const raw = new URLSearchParams(window.location.search).get('design')
  if (raw === '1' || raw === '2' || raw === '3' || raw === '4' || raw === '5' || raw === '6' || raw === '7' || raw === '8') {
    return raw
  }
  return '5'
}

interface HeroOtherRoutesProps {
  header: ReactNode
  trustBar?: ReactNode
  onJoinGym: () => void
}

export function HeroOtherRoutes({ header, trustBar, onJoinGym }: HeroOtherRoutesProps) {
  const [design, setDesign] = useState<DesignId>(readInitialDesign)
  const [activePillar, setActivePillar] = useState<(typeof EDITORIAL_PILLARS)[number]['id']>('speak')
  const [transformTab, setTransformTab] = useState<'before' | 'after'>('after')

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.set('design', design)
    window.history.replaceState({}, '', url.toString())
  }, [design])

  const selectedPillar = EDITORIAL_PILLARS.find(p => p.id === activePillar) ?? EDITORIAL_PILLARS[0]

  return (
    <div className="hor-root">
      {header}

      <main className="hor-stage">
        <div className="hor-container">
          {/* ============== DESIGN 5: Typographic Editorial + Interactive Matrix ============== */}
          {design === '5' && (
            <section className="hor-d5" aria-label="Editorial Communication Gym Hero">
              <p className="hor-eyebrow">VERBORA · COMMUNICATION GYM</p>
              <h1 className="hor-d5-h1">
                Stop practicing alone.
                <br />
                Start <span>speaking for real.</span>
              </h1>

              <div className="hor-d5-rule" />

              <div className="hor-d5-grid">
                <div className="hor-d5-col-lead">
                  <p className="hor-d5-desc">
                    A small-batch speaking community where you train fluency three days a week
                    through live conversations, debates, and real-time coaching.
                  </p>
                  <div className="hor-d1-actions">
                    <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                      <span>Join Founding Batch — ₹1,999/mo</span>
                      <ArrowRight size={15} />
                    </button>
                    <a href="/#courses" className="hor-btn-secondary">
                      <span>Explore Courses</span>
                    </a>
                  </div>
                </div>

                <div className="hor-d5-col-mid">
                  <div className="hor-d5-tabs" role="tablist" aria-label="Communication Gym pillars">
                    {EDITORIAL_PILLARS.map(pillar => (
                      <button
                        key={pillar.id}
                        type="button"
                        role="tab"
                        aria-selected={activePillar === pillar.id}
                        className={`hor-d5-tab ${activePillar === pillar.id ? 'is-active' : ''}`}
                        onClick={() => setActivePillar(pillar.id)}
                      >
                        {pillar.label}
                      </button>
                    ))}
                  </div>
                  <AnimatePresence mode="wait">
                    <motion.p
                      key={selectedPillar.id}
                      className="hor-d5-tab-copy"
                      initial={{ opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      transition={{ duration: 0.22 }}
                    >
                      {selectedPillar.summary}
                    </motion.p>
                  </AnimatePresence>
                </div>

                <div className="hor-d5-col-stats">
                  <div className="hor-d5-stat">
                    <strong>6–8</strong>
                    <span>Members / batch</span>
                  </div>
                  <div className="hor-d5-stat">
                    <strong>3×</strong>
                    <span>Live days weekly</span>
                  </div>
                  <div className="hor-d5-stat">
                    <strong>15%</strong>
                    <span>15-day guarantee</span>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ============== DESIGN 6: Weekly Rhythm Product Card ============== */}
          {design === '6' && (
            <section className="hor-d6-grid" aria-label="Weekly Rhythm Communication Gym Hero">
              <div>
                <p className="hor-eyebrow">VERBORA · FOUNDING MEMBERSHIP</p>
                <h1 className="hor-d6-h1">
                  Communication <span>Gym</span>
                </h1>
                <p className="hor-d6-tagline">Three days a week. Real conversations. Lasting confidence.</p>
                <p className="hor-d1-desc">
                  Consistent speaking builds fluency — just like training builds strength. Every
                  week follows a focused rhythm designed so every member actually speaks.
                </p>
                <div className="hor-d1-actions">
                  <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                    <span>Reserve Your Seat — ₹1,999/mo</span>
                    <ArrowRight size={15} />
                  </button>
                  <a href="/#courses" className="hor-btn-secondary">
                    <span>Explore Courses</span>
                  </a>
                </div>
              </div>

              <div className="hor-d6-card">
                <div className="hor-d6-card-head">
                  <div>
                    <span className="hor-bento-kicker">Weekly Session Rhythm</span>
                    <h3>How every batch trains</h3>
                  </div>
                  <span className="hor-d6-fee">₹1,999/mo</span>
                </div>

                <div className="hor-d6-days">
                  {WEEKLY_RHYTHM.map(item => (
                    <div key={item.day} className="hor-d6-day-row">
                      <span className="hor-d6-day-tag">{item.day}</span>
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.desc}</small>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hor-d6-seats">
                  <div className="hor-d6-seat-dots" aria-hidden="true">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <span key={idx} className={`hor-d6-seat-slot ${idx < 6 ? 'is-filled' : ''}`} />
                    ))}
                  </div>
                  <span>Limited to <strong>6–8 members</strong> per batch</span>
                </div>
              </div>
            </section>
          )}

          {/* ============== DESIGN 7: Interactive Before / After Transformation ============== */}
          {design === '7' && (
            <section className="hor-d7-grid" aria-label="Before and After Communication Gym Hero">
              <div>
                <p className="hor-eyebrow">COMMUNICATION GYM</p>
                <h1 className="hor-d7-h1">
                  Turn hesitation
                  <br />
                  into <span>presence.</span>
                </h1>
                <p className="hor-d1-desc">
                  You already know the words. We give you the consistent, supportive speaking
                  space to use them clearly in meetings, interviews, and daily life.
                </p>
                <div className="hor-d1-actions">
                  <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                    <span>Join Communication Gym</span>
                    <ArrowRight size={15} />
                  </button>
                  <a href="/#courses" className="hor-btn-secondary">
                    <span>Explore Courses</span>
                  </a>
                </div>
              </div>

              <div className="hor-d7-card">
                <div className="hor-d7-switch" role="tablist" aria-label="Before and after toggle">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={transformTab === 'before'}
                    className={`hor-d7-switch-btn ${transformTab === 'before' ? 'is-active' : ''}`}
                    onClick={() => setTransformTab('before')}
                  >
                    Before
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={transformTab === 'after'}
                    className={`hor-d7-switch-btn ${transformTab === 'after' ? 'is-active' : ''}`}
                    onClick={() => setTransformTab('after')}
                  >
                    With Communication Gym
                  </button>
                </div>

                <AnimatePresence mode="wait">
                  <motion.ul
                    key={transformTab}
                    className={`hor-d7-list ${transformTab === 'after' ? 'is-after' : 'is-before'}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                  >
                    {BEFORE_AFTER[transformTab].map(line => (
                      <li key={line}>
                        <span className="hor-d7-marker" aria-hidden="true">
                          {transformTab === 'after' ? <Check size={14} strokeWidth={2.4} /> : '—'}
                        </span>
                        <span>{line}</span>
                      </li>
                    ))}
                  </motion.ul>
                </AnimatePresence>

                <div className="hor-d7-card-foot">
                  <span>3 Days / Week · 6–8 Members / Batch</span>
                  <strong>₹1,999 / month</strong>
                </div>
              </div>
            </section>
          )}

          {/* ============== DESIGN 8: Sculptural Calm Luxury Center ============== */}
          {design === '8' && (
            <section className="hor-d8" aria-label="Sculptural Communication Gym Hero">
              <p className="hor-eyebrow">VERBORA</p>
              <h1 className="hor-d8-h1">
                Communication <span>Gym</span>
              </h1>
              <p className="hor-d8-sub">Speak. Debate. Role-play. Grow.</p>

              <div className="hor-d8-stage">
                <div className="hor-d8-anchor is-tl">
                  <strong>6–8 Members</strong>
                  <span>Small focused batch</span>
                </div>
                <div className="hor-d8-anchor is-tr">
                  <strong>3 Days / Week</strong>
                  <span>Live speaking drills</span>
                </div>

                <div className="hor-d8-frame">
                  <img
                    src={GYM_PHOTO_URL}
                    alt="VERBORA Communication Gym live practice session"
                  />
                </div>

                <div className="hor-d8-anchor is-bl">
                  <strong>₹1,999 / mo</strong>
                  <span>Founding membership</span>
                </div>
                <div className="hor-d8-anchor is-br">
                  <strong>15% Refund</strong>
                  <span>15-day confidence guarantee</span>
                </div>
              </div>

              <div className="hor-d2-actions">
                <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                  <span>Join Communication Gym</span>
                  <ArrowRight size={15} />
                </button>
                <a href="/#courses" className="hor-btn-secondary">
                  <span>Explore Courses</span>
                </a>
              </div>
            </section>
          )}

          {/* ============== DESIGN 1: Editorial Bento Split ============== */}
          {design === '1' && (
            <div className="hor-d1-grid">
              <div>
                <p className="hor-eyebrow">VERBORA · SIGNATURE COMMUNITY</p>
                <h1 className="hor-d1-h1">
                  Speak Confidently.
                  <br />
                  Train in Our{' '}
                  <span>Communication Gym.</span>
                </h1>
                <p className="hor-d1-desc">
                  Move beyond theory with small-batch debates, role plays, and extempore speaking
                  sessions built for real-life fluency.
                </p>
                <div className="hor-d1-actions">
                  <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                    <span>Join Communication Gym</span>
                    <ArrowRight size={15} />
                  </button>
                  <a href="/#courses" className="hor-btn-secondary">
                    <span>Explore Courses</span>
                  </a>
                </div>
              </div>

              <div className="hor-d1-bento">
                <div className="hor-bento-photo">
                  <img
                    src={GYM_PHOTO_URL}
                    alt="VERBORA Communication Gym live group speaking session"
                  />
                  <div className="hor-bento-scrim">
                    <div>
                      <strong>Communication Gym</strong>
                      <span>Speak. Debate. Role-play. Grow.</span>
                    </div>
                  </div>
                </div>

                <div className="hor-bento-tile">
                  <span className="hor-bento-kicker">Batch Rhythm</span>
                  <strong>3 Days / Week</strong>
                  <small>Focused batches of 6–8 members</small>
                </div>

                <button type="button" className="hor-bento-tile is-accent" onClick={onJoinGym}>
                  <span className="hor-bento-kicker">Founding Batch</span>
                  <div className="hor-bento-tile-row">
                    <strong>₹1,999 / mo</strong>
                    <ArrowUpRight size={20} />
                  </div>
                  <small>Reserve your seat today</small>
                </button>
              </div>
            </div>
          )}

          {/* ============== DESIGN 2: Centered Showcase ============== */}
          {design === '2' && (
            <div className="hor-d2">
              <p className="hor-eyebrow">INTRODUCING</p>
              <h1 className="hor-d2-h1">
                Communication <span>Gym</span>
              </h1>
              <p className="hor-d2-sub">
                A practical speaking community where hesitation turns into confident, everyday
                fluency — Speak. Debate. Role-play. Grow.
              </p>
              <div className="hor-d2-actions">
                <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                  <span>Reserve Your Seat — ₹1,999/mo</span>
                  <ArrowRight size={15} />
                </button>
                <a href="/#courses" className="hor-btn-secondary">
                  <span>View All Courses</span>
                </a>
              </div>

              <div className="hor-d2-card">
                <div className="hor-d2-photo">
                  <img
                    src={GYM_PHOTO_URL}
                    alt="VERBORA Communication Gym live practice session"
                  />
                </div>
                <div className="hor-d2-details">
                  <div className="hor-d2-item">
                    <span className="hor-d2-item-icon"><CalendarDays size={17} /></span>
                    <div>
                      <strong>3 Live Sessions Every Week</strong>
                      <small>Consistent practice that builds natural rhythm</small>
                    </div>
                  </div>
                  <div className="hor-d2-item">
                    <span className="hor-d2-item-icon"><Users size={17} /></span>
                    <div>
                      <strong>6–8 Members Per Batch</strong>
                      <small>Everyone speaks, practices, and gets feedback</small>
                    </div>
                  </div>
                  <div className="hor-d2-item">
                    <span className="hor-d2-item-icon"><MessageCircle size={17} /></span>
                    <div>
                      <strong>Debates, Role Plays &amp; Extempore</strong>
                      <small>Real-world scenarios without textbook boredom</small>
                    </div>
                  </div>
                  <div className="hor-d2-item">
                    <span className="hor-d2-item-icon"><ShieldCheck size={17} /></span>
                    <div>
                      <strong>Our Confidence Guarantee</strong>
                      <small>15% course fee refund within 15 days</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============== DESIGN 3: Panoramic Magazine ============== */}
          {design === '3' && (
            <div>
              <div className="hor-d3-top">
                <div>
                  <p className="hor-eyebrow">VERBORA · COMMUNICATION GYM</p>
                  <h1 className="hor-d3-h1">
                    A gym for <span>your voice.</span>
                  </h1>
                </div>
                <div className="hor-d3-right">
                  <p>
                    Consistent speaking practice in small, judgment-free batches. Build clarity,
                    structure, and presence three days every week.
                  </p>
                  <div className="hor-d1-actions" style={{ marginTop: 0 }}>
                    <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                      <span>Join Founding Batch</span>
                      <ArrowRight size={15} />
                    </button>
                    <a href="/#courses" className="hor-btn-secondary">
                      <span>Explore Courses</span>
                    </a>
                  </div>
                </div>
              </div>

              <div className="hor-d3-frame">
                <div className="hor-d3-banner">
                  <img
                    src={GYM_PHOTO_URL}
                    alt="VERBORA Communication Gym wide session view"
                  />
                </div>
                <div className="hor-d3-strip">
                  <div className="hor-d3-cell">
                    <span className="hor-d3-num">01</span>
                    <div>
                      <strong>6–8 Members / Batch</strong>
                      <small>Small group size so you get real airtime every session.</small>
                    </div>
                  </div>
                  <div className="hor-d3-cell">
                    <span className="hor-d3-num">02</span>
                    <div>
                      <strong>3 Days Every Week</strong>
                      <small>Group discussions, debates, role plays, and extempore drills.</small>
                    </div>
                  </div>
                  <div className="hor-d3-cell">
                    <span className="hor-d3-num">03</span>
                    <div>
                      <strong>₹1,999 / Month</strong>
                      <small>Founding membership for a practical speaking community.</small>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============== DESIGN 4: Dual-Path Choice Hero ============== */}
          {design === '4' && (
            <div>
              <div className="hor-d4-head">
                <p className="hor-eyebrow">VERBORA · COMMUNICATION SKILLS</p>
                <h1 className="hor-d4-h1">
                  Two ways to build <span>your voice.</span>
                </h1>
                <p className="hor-d4-sub">
                  Join our live practice community or choose a structured communication course.
                </p>
              </div>

              <div className="hor-d4-grid">
                <article className="hor-d4-card is-featured">
                  <div>
                    <div className="hor-d4-photo">
                      <img
                        src={GYM_PHOTO_URL}
                        alt="VERBORA Communication Gym session"
                      />
                    </div>
                    <p className="hor-eyebrow" style={{ marginTop: 18 }}>FLAGSHIP COMMUNITY</p>
                    <h2>
                      Communication <span>Gym</span>
                    </h2>
                    <p>
                      Speak. Debate. Role-play. Grow. Consistent live practice in small batches of
                      6–8 learners, three days every week.
                    </p>
                  </div>

                  <div className="hor-d4-meta-row">
                    <div className="hor-d4-price">
                      <strong>₹1,999</strong>
                      <span>/ month</span>
                    </div>
                    <button type="button" className="hor-btn-primary" onClick={onJoinGym}>
                      <span>Join Communication Gym</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </article>

                <article className="hor-d4-card">
                  <div>
                    <p className="hor-eyebrow">STRUCTURED PROGRAMS</p>
                    <h2>Guided Courses</h2>
                    <p>
                      Goal-specific training tracks designed for workplace, stage, and interview
                      readiness.
                    </p>

                    <div className="hor-d4-course-list">
                      {STRUCTURED_COURSES.map(course => (
                        <Link
                          key={course.id}
                          to="/courses/$courseSlug"
                          params={{ courseSlug: course.id }}
                          className="hor-d4-course-item"
                        >
                          <span>{course.name}</span>
                          <ArrowUpRight size={15} />
                        </Link>
                      ))}
                    </div>
                  </div>

                  <a href="/#courses" className="hor-btn-secondary" style={{ width: 'fit-content' }}>
                    <span>Explore All Courses</span>
                    <ArrowRight size={15} />
                  </a>
                </article>
              </div>
            </div>
          )}

          {trustBar && design !== '4' && (
            <div className="hor-trust-wrap">
              {trustBar}
            </div>
          )}
        </div>
      </main>

      {/* Bottom Floating Switcher Bar (#5–#8 featured first, #1–#4 kept for comparison) */}
      <nav className="hor-dock" aria-label="Alternative hero designs">
        {DESIGNS.map(item => (
          <button
            key={item.id}
            type="button"
            className={`hor-dock-btn ${design === item.id ? 'is-active' : ''}`}
            aria-pressed={design === item.id}
            onClick={() => setDesign(item.id)}
          >
            <span>#{item.short}</span>
            <span className="hor-dock-label">{item.label}</span>
          </button>
        ))}
        <Link to="/" className="hor-dock-back">
          <ArrowLeft size={13} />
          <span>Home</span>
        </Link>
      </nav>
    </div>
  )
}
