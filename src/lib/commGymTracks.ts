import type { OffersConfig } from '../types/database'

export type CommGymTrackId = 'students' | 'professionals'

export type CommGymActivityIconKey =
  | 'users'
  | 'mic'
  | 'sparkles'
  | 'message'
  | 'briefcase'
  | 'book'
  | 'target'

export interface CommGymTrackMeta {
  id: CommGymTrackId
  pill: string
  badge: string
  audienceLine: string
  heroPitch: string
  heroShortPitch: string
  sectionDesc: string
  regularPrice: number
  sessionsPerMonth: number
  schedule: string
  batchSize: string
  ctaLabel: string
  imageUrl: string
  imageAlt: string
  activities: ReadonlyArray<{ label: string; iconKey: CommGymActivityIconKey }>
}

export const COMM_GYM_TRACKS: Record<CommGymTrackId, CommGymTrackMeta> = {
  students: {
    id: 'students',
    pill: 'For Students',
    badge: 'FOR COLLEGE STUDENTS AND GRADUATES',
    audienceLine: 'For college students and graduates.',
    heroPitch:
      'For college students and graduates — master intellectual discussions, debates and rebuttals, impromptu speaking, critical thinking, real-world vocabulary, and group confidence.',
    heroShortPitch:
      'Think fast, debate sharply, and speak without hesitation through live discussions, impromptu speaking, and real-world group practice.',
    sectionDesc: 'For college students and graduates.',
    regularPrice: 1999,
    sessionsPerMonth: 12,
    schedule: '12 Sessions / Month',
    batchSize: 'Small Focused Cohort',
    ctaLabel: 'Join Students Batch',
    imageUrl: '/assets/comm-gym-circle.jpg',
    imageAlt: 'VERBORA Communication Gym session for college students and graduates',
    activities: [
      { label: 'Intellectual discussions', iconKey: 'message' },
      { label: 'Debates and rebuttals', iconKey: 'users' },
      { label: 'Impromptu speaking', iconKey: 'mic' },
      { label: 'Critical thinking', iconKey: 'sparkles' },
      { label: 'Vocabulary in real conversations', iconKey: 'book' },
      { label: 'Group interaction and confidence', iconKey: 'target' },
    ],
  },
  professionals: {
    id: 'professionals',
    pill: 'For Professionals',
    badge: 'FOR WORKING PROFESSIONALS AND ASPIRING LEADERS',
    audienceLine: 'For working professionals and aspiring leaders.',
    heroPitch:
      'For working professionals and aspiring leaders — sharpen executive presence, business and leadership communication, negotiation, difficult conversations, and stakeholder presentations.',
    heroShortPitch:
      'Influence rooms, negotiate with clarity, and lead high-stakes conversations through executive presence and live stakeholder role-plays.',
    sectionDesc: 'For working professionals and aspiring leaders.',
    regularPrice: 2999,
    sessionsPerMonth: 10,
    schedule: '10 Sessions / Month',
    batchSize: 'Small Executive Cohort',
    ctaLabel: 'Join Professionals Batch',
    imageUrl: '/assets/comm-gym-professionals.jpg',
    imageAlt: 'VERBORA Communication Gym session for working professionals and aspiring leaders',
    activities: [
      { label: 'Executive presence', iconKey: 'briefcase' },
      { label: 'Business communication', iconKey: 'message' },
      { label: 'Leadership communication', iconKey: 'users' },
      { label: 'Negotiation and persuasion', iconKey: 'target' },
      { label: 'Difficult conversations', iconKey: 'mic' },
      { label: 'Presentation and stakeholder management', iconKey: 'sparkles' },
    ],
  },
}

export function resolveCommGymOfferDiscountPercent(offersConfig?: OffersConfig): number {
  const isGymOfferActive = Boolean(
    offersConfig?.is_active &&
      (offersConfig.offer_mode === 'comm-gym' || offersConfig.comm_gym_offer_active)
  )
  if (!isGymOfferActive || !offersConfig) return 0

  const pct = Math.round(offersConfig.comm_gym_discount_percent || 0)
  if (pct > 0) return Math.min(95, pct)

  const monthly = Math.round(offersConfig.comm_gym_monthly_price || 0)
  const original = Math.round(offersConfig.comm_gym_original_price || 0)
  if (original > monthly && original > 0) {
    return Math.min(95, Math.round(((original - monthly) / original) * 100))
  }
  return 0
}

export function isCommGymOfferEnabled(offersConfig?: OffersConfig): boolean {
  return Boolean(
    offersConfig?.is_active &&
      (offersConfig.offer_mode === 'comm-gym' || offersConfig.comm_gym_offer_active)
  )
}

export function resolveCommGymTrackPricing(
  trackId: CommGymTrackId,
  offersConfig?: OffersConfig
) {
  const meta = COMM_GYM_TRACKS[trackId]
  const hasOffer = isCommGymOfferEnabled(offersConfig)
  const discountPct = hasOffer ? resolveCommGymOfferDiscountPercent(offersConfig) : 0
  const finalPrice =
    discountPct > 0
      ? Math.round(meta.regularPrice * (1 - discountPct / 100))
      : meta.regularPrice

  return {
    meta,
    hasOffer,
    discountPct,
    regularPrice: meta.regularPrice,
    finalPrice,
  }
}
