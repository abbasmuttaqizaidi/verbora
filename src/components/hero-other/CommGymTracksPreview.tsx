import { type ReactNode, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BriefcaseBusiness,
  Calendar,
  Check,
  CheckCircle2,
  GraduationCap,
  MessageSquare,
  Mic2,
  Rocket,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react'
import { COMM_GYM_HERO_PHOTO_URL } from './DualPathHero'
import { COMM_GYM_STATEMENT, COMM_GYM_TRACKS } from '../../lib/commGymTracks'
import './hero-other.css'
import './comm-gym-preview.css'

type VariantId = '1' | '2' | '3'
type TrackId = 'students' | 'professionals'

interface TrackInfo {
  id: TrackId
  pill: string
  badge: string
  heroPitch: string
  sectionDesc: string
  price: number
  schedule: string
  batchSize: string
  activities: ReadonlyArray<{ label: string; Icon: React.ComponentType<{ size?: number }> }>
  ctaLabel: string
}

const TRACKS: Record<TrackId, TrackInfo> = {
  students: {
    id: 'students',
    pill: COMM_GYM_TRACKS.students.pill,
    badge: COMM_GYM_TRACKS.students.badge,
    heroPitch: COMM_GYM_STATEMENT,
    sectionDesc: COMM_GYM_TRACKS.students.audienceLine,
    price: COMM_GYM_TRACKS.students.regularPrice,
    schedule: COMM_GYM_TRACKS.students.schedule,
    batchSize: '12 Sessions / Month',
    activities: [
      { label: 'Intellectual discussions', Icon: MessageSquare },
      { label: 'Debates and rebuttals', Icon: UsersRound },
      { label: 'Impromptu speaking', Icon: Mic2 },
      { label: 'Critical thinking', Icon: Sparkles },
      { label: 'Vocabulary in real conversations', Icon: BriefcaseBusiness },
      { label: 'Group interaction and confidence', Icon: GraduationCap },
    ],
    ctaLabel: 'Join Students Batch',
  },
  professionals: {
    id: 'professionals',
    pill: COMM_GYM_TRACKS.professionals.pill,
    badge: COMM_GYM_TRACKS.professionals.badge,
    heroPitch: COMM_GYM_STATEMENT,
    sectionDesc: COMM_GYM_TRACKS.professionals.audienceLine,
    price: COMM_GYM_TRACKS.professionals.regularPrice,
    schedule: COMM_GYM_TRACKS.professionals.schedule,
    batchSize: '10 Sessions / Month',
    activities: [
      { label: 'Executive presence', Icon: BriefcaseBusiness },
      { label: 'Business communication', Icon: MessageSquare },
      { label: 'Leadership communication', Icon: UsersRound },
      { label: 'Negotiation and persuasion', Icon: Sparkles },
      { label: 'Difficult conversations', Icon: Mic2 },
      { label: 'Presentation and stakeholder management', Icon: GraduationCap },
    ],
    ctaLabel: 'Join Professionals Batch',
  },
}

const PREVIEW_COURSES = [
  { id: 'spoken-english', title: 'Spoken English & Life Skills' },
  { id: 'business-english', title: 'Business Communication' },
  { id: 'public-speaking', title: 'Public Speaking' },
  { id: 'interview-preparation', title: 'Interview Preparation' },
  { id: 'personality-development', title: 'Personality Development' },
] as const

const VARIANT_META: Record<VariantId, { short: string; label: string; summary: string }> = {
  '1': {
    short: 'Option 1',
    label: 'Sync Toggle',
    summary:
      'Hero card aur neeche full section dono mein synced [For Students ₹1,999 | For Professionals ₹2,999] toggle.',
  },
  '2': {
    short: 'Option 2',
    label: '2-Card Compare',
    summary:
      'Hero mein split pricing chips aur neeche dono tracks (Students ₹1,999 vs Professionals ₹2,999) side-by-side.',
  },
  '3': {
    short: 'Option 3',
    label: 'Hero Simple + Modal',
    summary:
      'Hero bilkul clean/simple ("From ₹1,999/mo"); track toggle full section aur Join modal ke andar.',
  },
}

function readInitialVariant(): VariantId {
  if (typeof window === 'undefined') return '1'
  const raw = new URLSearchParams(window.location.search).get('variant')
  if (raw === '1' || raw === '2' || raw === '3') return raw
  return '1'
}

interface CommGymTracksPreviewProps {
  header: ReactNode
  trustBar?: ReactNode
}

export function CommGymTracksPreview({ header, trustBar }: CommGymTracksPreviewProps) {
  const [variant, setVariant] = useState<VariantId>(readInitialVariant)
  const [track, setTrack] = useState<TrackId>('students')
  const [modalOpen, setModalOpen] = useState(false)
  const [modalTrack, setModalTrack] = useState<TrackId>('students')
  const [allowModalTrackPick, setAllowModalTrackPick] = useState(true)

  useEffect(() => {
    if (typeof window === 'undefined') return
    const url = new URL(window.location.href)
    url.searchParams.set('variant', variant)
    window.history.replaceState({}, '', url.toString())
  }, [variant])

  const activeTrack = TRACKS[track]
  const activeModalTrack = TRACKS[modalTrack]

  const openJoin = (selected: TrackId, showTrackSelectorInModal: boolean) => {
    setModalTrack(selected)
    setAllowModalTrackPick(showTrackSelectorInModal)
    setModalOpen(true)
  }

  return (
    <div className="cgp-page">
      {header}

      {/* Top Helper Strip */}
      <div className="cgp-context-bar">
        <div className="hor-container">
          <div className="cgp-context-pill">
            <strong>{VARIANT_META[variant].short} · {VARIANT_META[variant].label}</strong>
            <span>{VARIANT_META[variant].summary}</span>
          </div>
        </div>
      </div>

      {/* HERO SECTION PREVIEW */}
      <section className="hor-home-hero cgp-hero-wrap" aria-label="Dual-Path Hero Preview">
        <div className="hor-container">
          <div className="hor-d4-head">
            <h1 className="hor-d4-h1">
              Two ways to build <span>your voice.</span>
            </h1>
          </div>

          <div className="hor-d4-grid">
            {/* LEFT CARD: Communication Gym */}
            <article className="hor-d4-card is-featured">
              <div>
                <div className="hor-d4-photo">
                  <img src={COMM_GYM_HERO_PHOTO_URL} alt="VERBORA Communication Gym" />
                  <span className="cgp-hero-corner-tag">
                    {variant === '1'
                      ? activeTrack.pill
                      : 'Students ₹1,999 · Professionals ₹2,999'}
                  </span>
                </div>

                {/* Option 1: Toggle inside Hero Card */}
                {variant === '1' && (
                  <div className="cgp-segmented" role="tablist" aria-label="Choose batch track">
                    {(['students', 'professionals'] as const).map(id => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={track === id}
                        className={`cgp-seg-btn ${track === id ? 'is-active' : ''}`}
                        onClick={() => setTrack(id)}
                      >
                        {id === 'students' ? <GraduationCap size={14} /> : <BriefcaseBusiness size={14} />}
                        <span>{TRACKS[id].pill}</span>
                        <span className="cgp-seg-price">₹{TRACKS[id].price.toLocaleString('en-IN')}</span>
                      </button>
                    ))}
                  </div>
                )}

                <p className="hor-eyebrow" style={{ marginTop: 16 }}>
                  {variant === '1' ? activeTrack.badge : 'FLAGSHIP COMMUNITY'}
                </p>
                <h2>
                  Communication <span>Gym</span>
                </h2>

                {variant === '1' && <p>{activeTrack.heroPitch}</p>}

                {variant === '2' && (
                  <>
                    <p>
                      Speak. Debate. Role-play. Grow — in separate curated peer batches for students
                      and working professionals.
                    </p>
                    <div className="cgp-hero-chips">
                      <button
                        type="button"
                        className="cgp-hero-chip"
                        onClick={() => openJoin('students', true)}
                      >
                        <GraduationCap size={15} />
                        <div>
                          <strong>Students Batch</strong>
                          <span>₹1,999 / month</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        className="cgp-hero-chip"
                        onClick={() => openJoin('professionals', true)}
                      >
                        <BriefcaseBusiness size={15} />
                        <div>
                          <strong>Professionals Batch</strong>
                          <span>₹2,999 / month</span>
                        </div>
                      </button>
                    </div>
                  </>
                )}

                {variant === '3' && (
                  <p>
                    {COMM_GYM_STATEMENT} Separate live cohorts for college students (12 sessions/month) and working professionals (10 sessions/month).
                  </p>
                )}
              </div>

              <div className="hor-d4-meta-row">
                <div className="hor-d4-price">
                  {variant === '1' ? (
                    <>
                      <strong>₹{activeTrack.price.toLocaleString('en-IN')}</strong>
                      <span>/ month</span>
                    </>
                  ) : (
                    <>
                      <span className="cgp-from-label">Starting</span>
                      <strong>₹1,999</strong>
                      <span>/ month</span>
                    </>
                  )}
                </div>

                {variant === '1' ? (
                  <button
                    type="button"
                    className="hor-btn-primary"
                    onClick={() => openJoin(track, true)}
                  >
                    <span>{activeTrack.ctaLabel}</span>
                    <ArrowRight size={15} />
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hor-btn-primary"
                    onClick={() => openJoin('students', true)}
                  >
                    <span>{variant === '2' ? 'Choose Batch & Join' : 'Join Communication Gym'}</span>
                    <ArrowRight size={15} />
                  </button>
                )}
              </div>
            </article>

            {/* RIGHT CARD: Guided Courses (untouched cleanly) */}
            <article className="hor-d4-card">
              <div>
                <p className="hor-eyebrow">STRUCTURED PROGRAMS</p>
                <h2>Guided Courses</h2>
                <p>
                  Goal-specific 1-on-1 training tracks designed for workplace, stage, and interview
                  readiness.
                </p>

                <div className="hor-d4-course-list">
                  {PREVIEW_COURSES.map(course => (
                    <Link
                      key={course.id}
                      to="/courses/$courseSlug"
                      params={{ courseSlug: course.id }}
                      className="hor-d4-course-item"
                    >
                      <span>{course.title}</span>
                      <ArrowUpRight size={15} />
                    </Link>
                  ))}
                </div>
              </div>

              <a href="#preview-gym-section" className="hor-btn-secondary" style={{ width: 'fit-content' }}>
                <span>See Gym Section Below</span>
                <ArrowRight size={15} />
              </a>
            </article>
          </div>

          {trustBar && <div className="hor-trust-wrap">{trustBar}</div>}
        </div>
      </section>

      {/* BOTTOM COMMUNICATION GYM SECTION PREVIEW */}
      <section className="comm-gym-section cgp-section-pad" id="preview-gym-section">
        <div className="comm-gym-ambient" aria-hidden="true" />
        <div className="comm-gym-shell">
          <div className="comm-gym-card">
            {/* Header Bar */}
            <header className="comm-gym-header-bar cgp-section-head">
              <div className="comm-gym-header-copy">
                <span className="comm-gym-brand-kicker">
                  Separate Curated Batches · Students &amp; Professionals
                </span>
                <div className="comm-gym-heading-block">
                  <h2 className="comm-gym-title">
                    Communication <span>Gym</span>
                  </h2>
                  <p className="comm-gym-tagline">Speak. Debate. Role-play. Grow.</p>
                </div>
              </div>

              {/* Option 1 & Option 3 use the Segmented Switcher in the Section Header */}
              {(variant === '1' || variant === '3') && (
                <div className="cgp-section-controls">
                  <div className="cgp-segmented is-large" role="tablist" aria-label="Gym audience">
                    {(['students', 'professionals'] as const).map(id => (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={track === id}
                        className={`cgp-seg-btn ${track === id ? 'is-active' : ''}`}
                        onClick={() => setTrack(id)}
                      >
                        {id === 'students' ? <GraduationCap size={15} /> : <BriefcaseBusiness size={15} />}
                        <span>{TRACKS[id].pill}</span>
                        <span className="cgp-seg-price">₹{TRACKS[id].price.toLocaleString('en-IN')}/mo</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {variant === '2' && (
                <div className="comm-gym-cta-row">
                  <span className="comm-gym-batch-note">
                    <UsersRound size={15} />
                    <span>Pick the cohort built for your stage</span>
                  </span>
                </div>
              )}
            </header>

            {/* OPTION 1 & OPTION 3 BODY: Single cohesive editorial layout adapting to active toggle */}
            {(variant === '1' || variant === '3') && (
              <div className="comm-gym-grid">
                <div className="comm-gym-left">
                  <p className="comm-gym-desc">{activeTrack.sectionDesc}</p>

                  <div className="comm-gym-highlights">
                    <div className="comm-gym-highlight-card">
                      <span className="comm-gym-highlight-icon">
                        <UsersRound size={21} />
                      </span>
                      <div className="comm-gym-highlight-text">
                        <span>Only 8</span>
                        <strong>{track === 'students' ? 'Students' : 'Professionals'}</strong>
                      </div>
                    </div>
                    <div className="comm-gym-highlight-card">
                      <span className="comm-gym-highlight-icon">
                        <Calendar size={21} />
                      </span>
                      <div className="comm-gym-highlight-text">
                        <span>{track === 'students' ? '12 Sessions' : '10 Sessions'}</span>
                        <strong>per Month</strong>
                      </div>
                    </div>
                    <div className="comm-gym-highlight-card">
                      <span className="comm-gym-highlight-icon">
                        <Mic2 size={21} />
                      </span>
                      <div className="comm-gym-highlight-text">
                        <span>Live Coach</span>
                        <strong>Feedback</strong>
                      </div>
                    </div>
                    <div className="comm-gym-highlight-card">
                      <span className="comm-gym-highlight-icon">
                        <Rocket size={21} />
                      </span>
                      <div className="comm-gym-highlight-text">
                        <span>Real</span>
                        <strong>Confidence</strong>
                      </div>
                    </div>
                  </div>

                  <div className="comm-gym-activities-box">
                    <div className="comm-gym-activities-head">
                      WHAT HAPPENS IN THE {track === 'students' ? 'STUDENTS' : 'PROFESSIONALS'} GYM?
                    </div>
                    <div className="comm-gym-activities-grid">
                      {activeTrack.activities.map(({ label, Icon }) => (
                        <div key={label} className="comm-gym-activity-item">
                          <span className="comm-gym-activity-icon">
                            <Icon size={19} />
                          </span>
                          <span>{label}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="comm-gym-media-col">
                  <div className="comm-gym-photo-wrap">
                    <img
                      src={COMM_GYM_HERO_PHOTO_URL}
                      alt="VERBORA Communication Gym session"
                      className="comm-gym-photo"
                    />
                  </div>

                  <div className="comm-gym-membership-card">
                    <div className="comm-gym-membership-copy">
                      <span className="comm-gym-membership-kicker">{activeTrack.badge}</span>
                      <div className="comm-gym-membership-price">
                        <strong>₹{activeTrack.price.toLocaleString('en-IN')}</strong>
                        <span>/ month</span>
                      </div>
                      <p className="comm-gym-membership-meta">
                        {activeTrack.schedule} &nbsp;&bull;&nbsp; {activeTrack.batchSize}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="hor-btn-primary"
                      onClick={() => openJoin(track, true)}
                    >
                      <span>{activeTrack.ctaLabel}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* OPTION 2 BODY: Two Side-by-Side Comparison Cards */}
            {variant === '2' && (
              <div className="cgp-compare-grid">
                {(['students', 'professionals'] as const).map(id => {
                  const info = TRACKS[id]
                  const isPro = id === 'professionals'
                  return (
                    <article
                      key={id}
                      className={`cgp-compare-card ${isPro ? 'is-pro' : ''}`}
                    >
                      <div className="cgp-compare-top">
                        <span className="cgp-compare-badge">
                          {isPro ? <BriefcaseBusiness size={14} /> : <GraduationCap size={14} />}
                          <span>{info.badge}</span>
                        </span>
                        <h3>{info.pill}</h3>
                        <p>{info.sectionDesc}</p>
                      </div>

                      <div className="cgp-compare-price">
                        <strong>₹{info.price.toLocaleString('en-IN')}</strong>
                        <span>/ month</span>
                        <small>{info.schedule} · {info.batchSize}</small>
                      </div>

                      <div className="cgp-compare-list">
                        {info.activities.map(({ label, Icon }) => (
                          <div key={label} className="cgp-compare-item">
                            <span className="cgp-compare-icon">
                              <Icon size={16} />
                            </span>
                            <span>{label}</span>
                          </div>
                        ))}
                      </div>

                      <button
                        type="button"
                        className={isPro ? 'hor-btn-primary cgp-compare-btn' : 'hor-btn-secondary cgp-compare-btn'}
                        onClick={() => openJoin(id, true)}
                      >
                        <span>{info.ctaLabel}</span>
                        <ArrowRight size={15} />
                      </button>
                    </article>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Preview Join Flow Modal */}
      {modalOpen && (
        <div
          className="cgp-modal-backdrop"
          onMouseDown={e => {
            if (e.target === e.currentTarget) setModalOpen(false)
          }}
        >
          <div className="cgp-modal-dialog" role="dialog" aria-modal="true" aria-label="Join Preview">
            <div className="cgp-modal-head">
              <div>
                <span className="hor-eyebrow">PREVIEW JOIN FLOW</span>
                <h3>Join Communication Gym</h3>
              </div>
              <button
                type="button"
                className="cgp-modal-close"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {allowModalTrackPick && (
              <div className="cgp-modal-tracks">
                {(['students', 'professionals'] as const).map(id => {
                  const info = TRACKS[id]
                  const selected = modalTrack === id
                  return (
                    <button
                      key={id}
                      type="button"
                      className={`cgp-modal-track-card ${selected ? 'is-selected' : ''}`}
                      onClick={() => setModalTrack(id)}
                    >
                      <div className="cgp-modal-track-head">
                        <span>{info.pill}</span>
                        {selected && <Check size={15} />}
                      </div>
                      <strong>₹{info.price.toLocaleString('en-IN')}/mo</strong>
                      <small>{info.batchSize}</small>
                    </button>
                  )
                })}
              </div>
            )}

            <div className="cgp-modal-summary">
              <CheckCircle2 size={16} />
              <span>
                Selected: <strong>{activeModalTrack.pill}</strong> ·{' '}
                <strong>₹{activeModalTrack.price.toLocaleString('en-IN')}/month</strong>
              </span>
            </div>

            <p className="cgp-modal-note">
              This is the interactive UX preview. Once you choose Option 1, 2, or 3, this will connect directly to the live Demo/Gym booking form &amp; Supabase leads.
            </p>
          </div>
        </div>
      )}

      {/* Bottom Floating Option Switcher Dock */}
      <nav className="hor-dock" aria-label="Communication Gym track UX options">
        {(['1', '2', '3'] as VariantId[]).map(id => (
          <button
            key={id}
            type="button"
            className={`hor-dock-btn ${variant === id ? 'is-active' : ''}`}
            aria-pressed={variant === id}
            onClick={() => setVariant(id)}
          >
            <span>{VARIANT_META[id].short}</span>
            <span className="hor-dock-label">{VARIANT_META[id].label}</span>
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
