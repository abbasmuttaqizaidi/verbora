import { useEffect, useMemo, useRef } from 'react'
import { createPortal } from 'react-dom'
import { Link } from '@tanstack/react-router'
import { motion, useReducedMotion } from 'motion/react'
import { ArrowRight, CheckCircle2, UsersRound, X } from 'lucide-react'
import {
  COMM_GYM_TRACKS,
  resolveCommGymTrackPricing,
} from '../lib/commGymTracks'
import type { OffersConfig } from '../types/database'
import { stripHtmlToText } from '../lib/richText'
import './offers.css'

export interface OfferCourseSummary {
  id: string
  title: string
  short?: string
  summary?: string
  cover?: string
  fee_amount: number
  discount_percent: number
  is_visible?: boolean
  is_upcoming?: boolean
}

export interface CommGymOfferConfig {
  /** Set when Communication Gym has a dedicated promotional discount */
  discountPercent?: number
  monthlyPrice?: number
  originalMonthlyPrice?: number
  tag?: string
  title?: string
  sub?: string
  prioritizeInHero?: boolean
}

export interface OffersModalProps {
  open: boolean
  onClose: () => void
  onBookDemo: () => void
  onJoinGym: () => void
  courses?: OfferCourseSummary[]
  commGymOffer?: CommGymOfferConfig
  offersConfig?: OffersConfig
}

export type OfferScope = 'single' | 'selected' | 'all' | 'comm-gym' | 'none'

interface ResolvedOfferState {
  scope: OfferScope
  discountedCourses: OfferCourseSummary[]
  samePercent: boolean
  minPct: number
  maxPct: number
  gymActive: boolean
  gymMonthly: number
  gymOriginalMonthly: number
  gymDiscountPct: number
}

interface SpotlightModel {
  tag: string
  sentence: string
  mobileSentence: string
}

function formatINR(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

function getDiscountedFee(fee: number, discountPercent: number): number {
  return Math.round(fee * (1 - discountPercent / 100))
}

function getCleanCourseOfferSummary(course: OfferCourseSummary): string {
  const plain = stripHtmlToText(course.summary || '')
  if (plain) {
    const escapedTitle = course.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const withoutLeadingTitle = plain
      .replace(new RegExp(`^${escapedTitle}\\s*`, 'i'), '')
      .trim()
    const text = withoutLeadingTitle || plain
    return text.length > 105 ? `${text.slice(0, 102).trimEnd()}...` : text
  }
  return (
    stripHtmlToText(course.short || '') ||
    'Personalized 1-on-1 spoken English & communication coaching.'
  )
}

/**
 * Merges raw visible courses with admin `OffersConfig` so the Hero Pill and OffersModal
 * reflect whichever scope the admin chose: auto, all-courses, selected-courses,
 * single-course, or comm-gym.
 */
export function applyOffersConfig(
  courses: OfferCourseSummary[] = [],
  offersConfig?: OffersConfig,
  fallbackCommGym?: CommGymOfferConfig
): {
  isActive: boolean
  effectiveCourses: OfferCourseSummary[]
  effectiveCommGym?: CommGymOfferConfig
  customHeadline: string
} {
  if (!offersConfig) {
    return {
      isActive: true,
      effectiveCourses: courses,
      effectiveCommGym: fallbackCommGym,
      customHeadline: '',
    }
  }

  if (!offersConfig.is_active) {
    return {
      isActive: false,
      effectiveCourses: [],
      effectiveCommGym: undefined,
      customHeadline: '',
    }
  }

  const mode = offersConfig.offer_mode
  const globalPct = Math.min(100, Math.max(0, Math.round(offersConfig.global_discount_percent || 0)))
  const customHeadline = (offersConfig.custom_headline || '').trim()

  const gymConfig: CommGymOfferConfig | undefined =
    mode === 'comm-gym' || offersConfig.comm_gym_offer_active
      ? {
          discountPercent: offersConfig.comm_gym_discount_percent,
          monthlyPrice: offersConfig.comm_gym_monthly_price,
          originalMonthlyPrice: offersConfig.comm_gym_original_price,
          tag: offersConfig.comm_gym_badge_text,
          title: offersConfig.comm_gym_title,
          sub: offersConfig.comm_gym_subtitle,
          prioritizeInHero: mode === 'comm-gym',
        }
      : fallbackCommGym

  if (mode === 'comm-gym') {
    return {
      isActive: true,
      effectiveCourses: courses.map(c => ({ ...c, discount_percent: 0 })),
      effectiveCommGym: gymConfig,
      customHeadline,
    }
  }

  if (mode === 'single-course') {
    const targetId = offersConfig.single_course_id
    return {
      isActive: true,
      effectiveCourses: courses.map(c => ({
        ...c,
        discount_percent:
          c.id === targetId
            ? (Number(c.discount_percent) || 0) > 0
              ? Number(c.discount_percent)
              : globalPct
            : 0,
      })),
      effectiveCommGym: gymConfig,
      customHeadline,
    }
  }

  if (mode === 'selected-courses') {
    const selectedSet = new Set(offersConfig.selected_course_ids || [])
    return {
      isActive: true,
      effectiveCourses: courses.map(c => ({
        ...c,
        discount_percent: selectedSet.has(c.id)
          ? (Number(c.discount_percent) || 0) > 0
            ? Number(c.discount_percent)
            : globalPct
          : 0,
      })),
      effectiveCommGym: gymConfig,
      customHeadline,
    }
  }

  if (mode === 'all-courses') {
    return {
      isActive: true,
      effectiveCourses: courses.map(c => ({
        ...c,
        discount_percent: globalPct > 0 ? globalPct : Number(c.discount_percent) || 0,
      })),
      effectiveCommGym: gymConfig,
      customHeadline,
    }
  }

  // 'auto': read live course discounts as-is
  return {
    isActive: true,
    effectiveCourses: courses,
    effectiveCommGym: gymConfig,
    customHeadline,
  }
}

/**
 * Classifies the live admin-controlled offer state into one of the 4 supported scopes:
 * - 'all': all active non-upcoming courses have discount_percent > 0
 * - 'selected': 2..(N-1) courses have discount_percent > 0
 * - 'single': exactly 1 individual course has discount_percent > 0
 * - 'comm-gym': Communication Gym offer (when no courses have discounts or prioritized)
 */
export function resolveOfferState(
  courses: OfferCourseSummary[] = [],
  commGymOffer?: CommGymOfferConfig
): ResolvedOfferState {
  const activeCourses = courses.filter(c => c.is_visible !== false && !c.is_upcoming)
  const discountedCourses = activeCourses.filter(c => (Number(c.discount_percent) || 0) > 0)

  const percents = discountedCourses.map(c => Math.round(c.discount_percent))
  const maxPct = percents.length > 0 ? Math.max(...percents) : 0
  const minPct = percents.length > 0 ? Math.min(...percents) : 0
  const samePercent = percents.length > 0 && minPct === maxPct

  const gymMonthly = commGymOffer?.monthlyPrice ?? COMM_GYM_TRACKS.students.regularPrice
  const gymOriginalMonthly = commGymOffer?.originalMonthlyPrice ?? 0
  const gymDiscountPct = Math.round(commGymOffer?.discountPercent ?? 0)
  const gymActive = Boolean(commGymOffer)

  let scope: OfferScope = 'none'
  if (commGymOffer?.prioritizeInHero || (discountedCourses.length === 0 && gymActive)) {
    scope = 'comm-gym'
  } else if (discountedCourses.length === 1) {
    scope = 'single'
  } else if (activeCourses.length > 0 && discountedCourses.length === activeCourses.length) {
    scope = 'all'
  } else if (discountedCourses.length > 1) {
    scope = 'selected'
  }

  return {
    scope,
    discountedCourses,
    samePercent,
    minPct,
    maxPct,
    gymActive,
    gymMonthly,
    gymOriginalMonthly,
    gymDiscountPct,
  }
}

export function buildSpotlightModel(
  state: ResolvedOfferState,
  commGymOffer?: CommGymOfferConfig,
  customHeadline?: string
): SpotlightModel | null {
  const { scope, discountedCourses, samePercent, maxPct, gymDiscountPct } = state
  if (scope === 'none') return null

  const override = (customHeadline || '').trim()
  const staticSentence = override || 'Limited-time savings available on VERBORA coaching.'
  const staticMobileSentence = 'Limited-time savings'

  if (scope === 'comm-gym') {
    const tag =
      commGymOffer?.tag || (gymDiscountPct > 0 ? `${gymDiscountPct}% OFF` : 'Founding Offer')
    return {
      tag,
      sentence: staticSentence,
      mobileSentence: staticMobileSentence,
    }
  }

  if (scope === 'single') {
    const pct = Math.round(discountedCourses[0].discount_percent)
    return {
      tag: `${pct}% OFF`,
      sentence: staticSentence,
      mobileSentence: staticMobileSentence,
    }
  }

  const discountLabel = samePercent ? `Flat ${maxPct}% OFF` : `Up to ${maxPct}% OFF`

  return {
    tag: discountLabel,
    sentence: staticSentence,
    mobileSentence: staticMobileSentence,
  }
}

/**
 * Slim Top-Center Hero Offer Pill.
 * Displays ONE crisp single sentence + an "Offers" button that opens the OffersModal.
 */
export function HeroOfferBrief({
  courses = [],
  commGymOffer,
  offersConfig,
  onOpenOffers,
}: {
  courses?: OfferCourseSummary[]
  commGymOffer?: CommGymOfferConfig
  offersConfig?: OffersConfig
  onOpenOffers: () => void
}) {
  const reducedMotion = Boolean(useReducedMotion())

  const { isActive, effectiveCourses, effectiveCommGym, customHeadline } = useMemo(
    () => applyOffersConfig(courses, offersConfig, commGymOffer),
    [courses, offersConfig, commGymOffer]
  )
  const state = useMemo(
    () => resolveOfferState(effectiveCourses, effectiveCommGym),
    [effectiveCourses, effectiveCommGym]
  )
  const model = useMemo(
    () => (isActive ? buildSpotlightModel(state, effectiveCommGym, customHeadline) : null),
    [isActive, state, effectiveCommGym, customHeadline]
  )

  if (!model) return null

  return (
    <div className="vhm-offer-strip-shell">
      <motion.button
        type="button"
        className="vhm-offer-ribbon"
        initial={reducedMotion ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        onClick={onOpenOffers}
      >
        <span className="vhm-offer-ribbon-tag">
          <span>{model.tag}</span>
        </span>

        <span className="vhm-offer-ribbon-sentence">{model.sentence}</span>
        <span className="vhm-offer-ribbon-sentence-mobile">{model.mobileSentence}</span>

        <span className="vhm-offer-ribbon-cta">
          <span>Offers</span>
          <ArrowRight size={13} strokeWidth={2.3} />
        </span>
      </motion.button>
    </div>
  )
}

/**
 * Dynamic Admin-Driven Offers Modal.
 * Opens from the Hero Spotlight without duplicating course cards on the landing page.
 */
export function OffersModal({
  open,
  onClose,
  onBookDemo,
  onJoinGym,
  courses = [],
  commGymOffer,
  offersConfig,
}: OffersModalProps) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  const { isActive, effectiveCourses, effectiveCommGym } = useMemo(
    () => applyOffersConfig(courses, offersConfig, commGymOffer),
    [courses, offersConfig, commGymOffer]
  )

  const state = useMemo(
    () => resolveOfferState(effectiveCourses, effectiveCommGym),
    [effectiveCourses, effectiveCommGym]
  )

  useEffect(() => {
    if (!open) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prevOverflow
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  if (!open || !isActive || typeof document === 'undefined' || state.scope === 'none') {
    return null
  }

  const {
    scope,
    discountedCourses,
    samePercent,
    maxPct,
    gymActive,
    gymDiscountPct,
  } = state

  const discountTag = samePercent ? `Flat ${maxPct}% OFF` : `Up to ${maxPct}% OFF`

  const modalTitle =
    scope === 'comm-gym'
      ? 'Communication Gym Offer'
      : scope === 'single'
        ? gymActive
          ? 'Special Course & Comm Gym Offer'
          : 'Special Course Offer'
        : scope === 'all'
          ? gymActive
            ? `${discountTag} on All Courses + Comm Gym`
            : `${discountTag} on All Courses`
          : gymActive
            ? `${discountTag} on Selected Courses + Comm Gym`
            : `${discountTag} on Selected Courses`

  const modalSubtitle =
    scope === 'comm-gym'
      ? 'Join our live small-batch speaking community at founding membership pricing.'
      : scope === 'single'
        ? 'Limited-time 1-on-1 enrollment savings.'
        : scope === 'all'
          ? 'Every structured 1-on-1 coaching program includes limited-time enrollment savings.'
          : 'Courses currently available with limited-time fee discounts.'

  return createPortal(
    <div
      className="offers-modal-backdrop"
      onMouseDown={e => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="offers-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={modalTitle}
      >
        <div className="offers-modal-header">
          <div className="offers-modal-head-copy">
            <span className="offers-modal-kicker">
              <span>Active Offers</span>
            </span>
            <h2>{modalTitle}</h2>
            <p>{modalSubtitle}</p>
          </div>
          <button
            type="button"
            className="offers-modal-close"
            onClick={onClose}
            aria-label="Close offers modal"
          >
            <X size={18} strokeWidth={2.2} />
          </button>
        </div>

        <div className="offers-modal-body">
          {/* Single Individual Course View */}
          {scope === 'single' && (() => {
            const course = discountedCourses[0]
            const pct = Math.round(course.discount_percent)
            const finalFee = getDiscountedFee(course.fee_amount, pct)
            const savings = Math.max(0, course.fee_amount - finalFee)
            const coverSrc = course.cover || `/assets/courses-cover/${course.id}.png`

            return (
              <div className="offers-modal-single">
                <div className="offers-modal-single-top">
                  <div className="offers-modal-single-media">
                    {coverSrc && <img src={coverSrc} alt={course.title} />}
                  </div>

                  <div className="offers-modal-single-info">
                    <div className="offers-modal-single-head">
                      <h3>{course.title}</h3>
                      <span className="offers-modal-pct-badge">{pct}% OFF</span>
                    </div>
                    <p>{getCleanCourseOfferSummary(course)}</p>

                    <div className="offers-modal-price-row">
                      <strong>{formatINR(finalFee)}</strong>
                      <del>{formatINR(course.fee_amount)}</del>
                      {savings > 0 && (
                        <span className="offers-modal-save-pill">Save {formatINR(savings)}</span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="offers-modal-single-actions">
                  <Link
                    to="/courses/$courseSlug"
                    params={{ courseSlug: course.id }}
                    className="offers-modal-primary-btn"
                    onClick={onClose}
                  >
                    <span>Explore Course</span>
                    <ArrowRight size={14} strokeWidth={2.2} />
                  </Link>
                  <button
                    type="button"
                    className="offers-modal-secondary-btn"
                    onClick={() => {
                      onClose()
                      onBookDemo()
                    }}
                  >
                    <span>Book Free Demo</span>
                  </button>
                </div>
              </div>
            )
          })()}

          {/* Selected or All Courses Compact List */}
          {(scope === 'selected' || scope === 'all') && (
            <div className="offers-modal-list">
              {discountedCourses.map(course => {
                const pct = Math.round(course.discount_percent)
                const finalFee = getDiscountedFee(course.fee_amount, pct)
                const savings = Math.max(0, course.fee_amount - finalFee)
                const coverSrc = course.cover || `/assets/courses-cover/${course.id}.png`

                return (
                  <Link
                    key={course.id}
                    to="/courses/$courseSlug"
                    params={{ courseSlug: course.id }}
                    className="offers-modal-row"
                    onClick={onClose}
                  >
                    <div className="offers-modal-row-thumb">
                      {coverSrc && <img src={coverSrc} alt="" />}
                    </div>

                    <div className="offers-modal-row-copy">
                      <div className="offers-modal-row-title">
                        <strong>{course.title}</strong>
                        <span className="offers-modal-row-pct">{pct}% OFF</span>
                      </div>
                      {course.short && <small>{stripHtmlToText(course.short)}</small>}
                    </div>

                    <div className="offers-modal-row-price">
                      <strong>{formatINR(finalFee)}</strong>
                      <div className="offers-modal-row-meta">
                        <del>{formatINR(course.fee_amount)}</del>
                        {savings > 0 && <span>Save {formatINR(savings)}</span>}
                      </div>
                    </div>

                    <ArrowRight size={16} className="offers-modal-row-arrow" />
                  </Link>
                )
              })}
            </div>
          )}

          {/* Communication Gym Offer Block */}
          {(scope === 'comm-gym' || Boolean(effectiveCommGym)) && (() => {
            const studentTrack = resolveCommGymTrackPricing('students', offersConfig)
            const proTrack = resolveCommGymTrackPricing('professionals', offersConfig)
            const effectivePct = studentTrack.discountPct || gymDiscountPct

            return (
              <div className="offers-modal-gym">
                <div className="offers-modal-gym-copy">
                  <span className="offers-modal-gym-badge">
                    <UsersRound size={13} strokeWidth={2.2} />
                    <span>
                      {effectivePct > 0
                        ? `${effectivePct}% OFF`
                        : effectiveCommGym?.tag || 'Founding Batch'}
                    </span>
                  </span>
                  <h3>{effectiveCommGym?.title || 'Communication Gym Membership'}</h3>
                  <p>
                    {effectiveCommGym?.sub ||
                      'Separate live cohorts for college students and working professionals.'}
                  </p>
                  <div className="offers-modal-gym-perks">
                    <span>
                      <CheckCircle2 size={13} /> {COMM_GYM_TRACKS.students.pill}: {formatINR(studentTrack.finalPrice)}/mo ({COMM_GYM_TRACKS.students.schedule})
                    </span>
                    <span>
                      <CheckCircle2 size={13} /> {COMM_GYM_TRACKS.professionals.pill}: {formatINR(proTrack.finalPrice)}/mo ({COMM_GYM_TRACKS.professionals.schedule})
                    </span>
                  </div>
                </div>

                <div className="offers-modal-gym-action">
                  <div className="offers-modal-gym-price">
                    <strong>{formatINR(studentTrack.finalPrice)}</strong>
                    <span>/ mo onwards</span>
                    {studentTrack.finalPrice < studentTrack.regularPrice && (
                      <del>{formatINR(studentTrack.regularPrice)}</del>
                    )}
                  </div>
                  <button
                    type="button"
                    className="offers-modal-gym-btn"
                    onClick={() => {
                      onClose()
                      onJoinGym()
                    }}
                  >
                    <span>Join Comm Gym</span>
                    <ArrowRight size={14} strokeWidth={2.2} />
                  </button>
                </div>
              </div>
            )
          })()}
        </div>

        <div className="offers-modal-footer">
          <span className="offers-modal-guarantee">
            <CheckCircle2 size={14} /> Includes 15% Course Fee Refund Guarantee within 15 days
          </span>
          {scope !== 'single' && (
            <button
              type="button"
              className="offers-modal-primary-btn"
              onClick={() => {
                onClose()
                onBookDemo()
              }}
            >
              <span>Book Free Demo</span>
              <ArrowRight size={14} strokeWidth={2.2} />
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  )
}
