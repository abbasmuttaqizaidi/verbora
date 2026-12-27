import { useEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { HeroOfferBrief, type OfferCourseSummary } from '../OffersSection'
import {
  COMM_GYM_TRACKS,
  type CommGymTrackId,
  resolveCommGymTrackPricing,
} from '../../lib/commGymTracks'
import type { OffersConfig } from '../../types/database'
import './hero-other.css'

export const COMM_GYM_HERO_PHOTO_URL = '/assets/comm-gym-circle.jpg'

let hasPlayedDesktopCardEntranceOnLoad = false
let hasShownCoursesOrbOnLoad = false

const FALLBACK_STRUCTURED_COURSES: ReadonlyArray<{
  id: string
  title: string
  discount_percent?: number
}> = [
  { id: 'spoken-english', title: 'Spoken English & Life Skills' },
  { id: 'business-english', title: 'Business Communication' },
  { id: 'public-speaking', title: 'Public Speaking' },
  { id: 'interview-preparation', title: 'Interview Preparation' },
  { id: 'personality-development', title: 'Personality Development' },
]

export interface DualPathHeroProps {
  courses?: OfferCourseSummary[]
  isCoursesLoading?: boolean
  offersConfig?: OffersConfig
  selectedTrack?: CommGymTrackId
  onTrackChange?: (track: CommGymTrackId) => void
  onJoinGym: (track?: CommGymTrackId) => void
  onOpenOffers?: () => void
}

export function DualPathHero({
  courses = [],
  isCoursesLoading = false,
  offersConfig,
  selectedTrack,
  onTrackChange,
  onJoinGym,
  onOpenOffers,
}: DualPathHeroProps) {
  const [internalTrack, setInternalTrack] = useState<CommGymTrackId>('students')
  const [trackSwitchCount, setTrackSwitchCount] = useState(0)
  const [activeMobileCard, setActiveMobileCard] = useState<0 | 1>(0)
  const [animateDesktopEntrance] = useState(() => !hasPlayedDesktopCardEntranceOnLoad)
  const [minOrbWindowActive, setMinOrbWindowActive] = useState(
    () => Boolean(isCoursesLoading) && !hasShownCoursesOrbOnLoad,
  )
  const sliderRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const entranceTimer = window.setTimeout(() => {
      hasPlayedDesktopCardEntranceOnLoad = true
    }, 1500)
    return () => window.clearTimeout(entranceTimer)
  }, [])

  useEffect(() => {
    if (!minOrbWindowActive) return
    const orbTimer = window.setTimeout(() => {
      hasShownCoursesOrbOnLoad = true
      setMinOrbWindowActive(false)
    }, 1250)
    return () => window.clearTimeout(orbTimer)
  }, [minOrbWindowActive])

  const showCoursesOrb = isCoursesLoading || minOrbWindowActive
  const activeTrack = selectedTrack ?? internalTrack
  const handleSelectTrack = (next: CommGymTrackId) => {
    if (next !== activeTrack) {
      setTrackSwitchCount(count => count + 1)
    }
    setInternalTrack(next)
    onTrackChange?.(next)
  }

  const handleSliderScroll = () => {
    const el = sliderRef.current
    if (!el) return
    const threshold = el.clientWidth * 0.35
    setActiveMobileCard(el.scrollLeft > threshold ? 1 : 0)
  }

  const scrollToCard = (index: 0 | 1) => {
    const el = sliderRef.current
    if (!el) return
    const cards = el.querySelectorAll<HTMLElement>('.hor-d4-card')
    const target = cards[index]
    if (!target) return
    const paddingLeft = Number.parseFloat(window.getComputedStyle(el).paddingLeft || '0') || 0
    el.scrollTo({
      left: Math.max(0, target.offsetLeft - paddingLeft),
      behavior: 'smooth',
    })
    setActiveMobileCard(index)
  }

  const trackPricing = resolveCommGymTrackPricing(activeTrack, offersConfig)

  const courseRows =
    courses.length > 0
      ? courses
          .filter(c => c.is_visible !== false && !c.is_upcoming)
          .slice(0, 6)
          .map(c => ({
            id: c.id,
            title: c.title,
            discount_percent: Math.round(Number(c.discount_percent) || 0),
          }))
      : FALLBACK_STRUCTURED_COURSES

  return (
    <div>
      {onOpenOffers && (
        <HeroOfferBrief
          courses={courses}
          offersConfig={offersConfig}
          onOpenOffers={onOpenOffers}
        />
      )}

      <div className="hor-d4-head">
        <h1 className="hor-d4-h1">
          Two ways to build <span>your voice.</span>
        </h1>
      </div>

      <div
        ref={sliderRef}
        className="hor-d4-grid"
        onScroll={handleSliderScroll}
      >
        <article className={`hor-d4-card is-featured ${animateDesktopEntrance ? 'is-enter-left' : ''}`}>
          <div>
            <div className="hor-d4-photo">
              {(['students', 'professionals'] as const).map(id => (
                <img
                  key={id}
                  src={COMM_GYM_TRACKS[id].imageUrl}
                  alt={COMM_GYM_TRACKS[id].imageAlt}
                  className={activeTrack === id ? 'is-active' : undefined}
                />
              ))}
              {trackPricing.hasOffer && trackPricing.discountPct > 0 && (
                <span className="hor-d4-offer-badge">{trackPricing.discountPct}% OFF</span>
              )}
            </div>

            <div
              className="cg-track-toggle"
              data-active={activeTrack}
              role="tablist"
              aria-label="Choose Communication Gym track"
            >
              {(['students', 'professionals'] as const).map(id => {
                const info = resolveCommGymTrackPricing(id, offersConfig)
                const isSelected = activeTrack === id
                return (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    className={`cg-track-btn ${isSelected ? 'is-active' : ''}`}
                    onClick={() => handleSelectTrack(id)}
                  >
                    <span>{COMM_GYM_TRACKS[id].pill}</span>
                    <span className="cg-track-price">
                      ₹{info.finalPrice.toLocaleString('en-IN')}
                    </span>
                  </button>
                )
              })}
            </div>

            <h2 className="hor-d4-gym-title">
              Communication <span>Gym</span>
            </h2>

            <p
              key={`summary-${trackSwitchCount}`}
              className={`hor-d4-track-summary ${trackSwitchCount > 0 ? 'is-switching' : ''}`}
            >
              {trackPricing.meta.heroShortPitch}
            </p>
          </div>

          <div className="hor-d4-meta-row">
            <div className="hor-d4-price-mask">
              <div
                key={`price-${trackSwitchCount}`}
                className={`hor-d4-price ${trackSwitchCount > 0 ? 'is-switching' : ''}`}
              >
                <strong>₹{trackPricing.finalPrice.toLocaleString('en-IN')}</strong>
                <span>/ month</span>
                {trackPricing.hasOffer && trackPricing.discountPct > 0 && (
                  <del className="hor-d4-price-strike">
                    ₹{trackPricing.regularPrice.toLocaleString('en-IN')}
                  </del>
                )}
                <small className="hor-d4-session-note">{trackPricing.meta.schedule}</small>
              </div>
            </div>
            <button
              type="button"
              className="hor-btn-primary"
              onClick={() => onJoinGym(activeTrack)}
            >
              <span className="hor-d4-cta-mask">
                <span
                  key={`cta-${trackSwitchCount}`}
                  className={trackSwitchCount > 0 ? 'hor-d4-cta-swap' : undefined}
                >
                  {trackPricing.meta.ctaLabel}
                </span>
              </span>
              <ArrowRight size={15} />
            </button>
          </div>
        </article>

        <article className={`hor-d4-card ${animateDesktopEntrance ? 'is-enter-right' : ''}`}>
          <div className="hor-d4-courses-top">
            <p className="hor-eyebrow">STRUCTURED PROGRAMS</p>
            <h2>Guided Courses</h2>
            <p>
              Goal-specific training tracks designed for workplace, stage, and interview
              readiness.
            </p>

            {showCoursesOrb ? (
              <div
                className="hor-d4-orb-stage"
                role="status"
                aria-live="polite"
                aria-label="Loading guided courses"
              >
                <div className="hor-d4-orb-wrap" aria-hidden="true">
                  <span className="hor-d4-orb-ripple" />
                  <span className="hor-d4-orb-ripple is-delayed" />
                  <span className="hor-d4-orb-halo" />
                  <span className="hor-d4-orb-ring" />
                  <span className="hor-d4-orb-core" />
                </div>
                <span className="hor-d4-orb-caption">
                  <span>Curating your learning tracks</span>
                </span>
              </div>
            ) : (
              <div className="hor-d4-course-list is-revealed">
                {courseRows.map(course => (
                  <Link
                    key={course.id}
                    to="/courses/$courseSlug"
                    params={{ courseSlug: course.id }}
                    className="hor-d4-course-item"
                  >
                    <span className="hor-d4-course-title">{course.title}</span>
                    <span className="hor-d4-course-right">
                      {(course.discount_percent ?? 0) > 0 && (
                        <span className="hor-d4-course-discount">
                          {course.discount_percent}% OFF
                        </span>
                      )}
                      <ArrowUpRight size={15} />
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <a
            href="#courses"
            className="hor-btn-secondary"
            style={{ width: 'fit-content' }}
            onClick={e => {
              const target = document.getElementById('courses')
              if (target) {
                e.preventDefault()
                target.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
            }}
          >
            <span>Explore All Courses</span>
            <ArrowRight size={15} />
          </a>
        </article>
      </div>

      <div className="hor-d4-mobile-dots" aria-label="Switch hero cards">
        <button
          type="button"
          className={`hor-d4-mobile-dot ${activeMobileCard === 0 ? 'is-active' : ''}`}
          onClick={() => scrollToCard(0)}
        >
          Communication Gym
        </button>
        <button
          type="button"
          className={`hor-d4-mobile-dot ${activeMobileCard === 1 ? 'is-active' : ''}`}
          onClick={() => scrollToCard(1)}
        >
          Structured Programs
        </button>
      </div>
    </div>
  )
}
