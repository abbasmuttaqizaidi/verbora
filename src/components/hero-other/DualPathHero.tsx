import { useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { HeroOfferBrief, type OfferCourseSummary } from '../OffersSection'
import {
  COMM_GYM_STATEMENT,
  COMM_GYM_TRACKS,
  type CommGymTrackId,
  resolveCommGymTrackPricing,
} from '../../lib/commGymTracks'
import type { OffersConfig } from '../../types/database'
import './hero-other.css'

export const COMM_GYM_HERO_PHOTO_URL = '/assets/comm-gym-circle.jpg'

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
  offersConfig?: OffersConfig
  selectedTrack?: CommGymTrackId
  onTrackChange?: (track: CommGymTrackId) => void
  onJoinGym: (track?: CommGymTrackId) => void
  onOpenOffers?: () => void
}

export function DualPathHero({
  courses = [],
  offersConfig,
  selectedTrack,
  onTrackChange,
  onJoinGym,
  onOpenOffers,
}: DualPathHeroProps) {
  const [internalTrack, setInternalTrack] = useState<CommGymTrackId>('students')
  const [activeMobileCard, setActiveMobileCard] = useState<0 | 1>(0)
  const sliderRef = useRef<HTMLDivElement | null>(null)
  const activeTrack = selectedTrack ?? internalTrack
  const handleSelectTrack = (next: CommGymTrackId) => {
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
          .slice(0, 5)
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
        <article className="hor-d4-card is-featured">
          <div>
            <div className="hor-d4-photo">
              <img
                src={COMM_GYM_HERO_PHOTO_URL}
                alt="VERBORA Communication Gym session"
              />
              {trackPricing.hasOffer && trackPricing.discountPct > 0 ? (
                <span className="hor-d4-offer-badge">{trackPricing.discountPct}% OFF</span>
              ) : (
                <span className="hor-d4-track-badge">{trackPricing.meta.pill}</span>
              )}
            </div>

            <div className="cg-track-toggle" role="tablist" aria-label="Choose Communication Gym track">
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

            <p className="hor-d4-statement">{COMM_GYM_STATEMENT}</p>

            <p className="hor-d4-audience-caption">
              {trackPricing.meta.audienceLine} · <strong>{trackPricing.meta.schedule}</strong>
            </p>

            <div className="hor-d4-focus-pills">
              {trackPricing.meta.activities.map(item => (
                <span key={item.label} className="hor-d4-focus-pill">
                  {item.label}
                </span>
              ))}
            </div>
          </div>

          <div className="hor-d4-meta-row">
            <div className="hor-d4-price">
              <strong>₹{trackPricing.finalPrice.toLocaleString('en-IN')}</strong>
              <span>/ month</span>
              {trackPricing.hasOffer && trackPricing.discountPct > 0 && (
                <del className="hor-d4-price-strike">
                  ₹{trackPricing.regularPrice.toLocaleString('en-IN')}
                </del>
              )}
              <small className="hor-d4-session-note">{trackPricing.meta.schedule}</small>
            </div>
            <button
              type="button"
              className="hor-btn-primary"
              onClick={() => onJoinGym(activeTrack)}
            >
              <span>{trackPricing.meta.ctaLabel}</span>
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
              {courseRows.map(course => (
                <Link
                  key={course.id}
                  to="/courses/$courseSlug"
                  params={{ courseSlug: course.id }}
                  className="hor-d4-course-item"
                >
                  <span>{course.title}</span>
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
