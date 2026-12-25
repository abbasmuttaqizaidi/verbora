import type { SceneDefinition, SceneId } from './motion.types'

/**
 * Centralized master timeline configuration (6.0s seamless loop).
 * Edit scene boundaries, copy, and easing curves here without touching scene logic.
 */
export const SCENES: readonly SceneDefinition[] = [
  { id: 'search', start: 0, end: 2000, theme: 'light', label: 'The question' },
  { id: 'struggle', start: 2000, end: 3250, theme: 'light', label: 'The struggle' },
  { id: 'programs', start: 3250, end: 5000, theme: 'light', label: 'Communication Gym' },
  { id: 'brand', start: 5000, end: 6000, theme: 'light', label: 'VERBORA' },
] as const

export const TOTAL_DURATION = SCENES[SCENES.length - 1].end

export function getSceneBounds(id: SceneId): { start: number; end: number } {
  const def = SCENES.find(s => s.id === id)
  return def ? { start: def.start, end: def.end } : { start: 0, end: TOTAL_DURATION }
}

/** Intro completes 200ms before the final brand scene ends for a seamless Phase 2 handoff. */
export const INTRO_COMPLETE_AT_MS = getSceneBounds('brand').end - 200

export const SMOOTH_EASE = [0.22, 1, 0.36, 1] as const

export const SOFT_SPRING = {
  type: 'spring',
  stiffness: 180,
  damping: 24,
  mass: 0.8,
} as const

export const HERO_STATIC_COPY = {
  eyebrow: 'COMMUNICATION. REIMAGINED.',
  headline: 'Your voice changes everything.',
  description:
    'Build the confidence to speak, express and grow with practical communication training designed for real life.',
  mobileDescription:
    'Build the confidence to speak, express and grow with practical real-life training.',
  primaryCta: 'Join Contest',
  secondaryCta: 'Explore Programs',
} as const

export const STAGE_COPY = {
  searchQuestion: 'How to speak English fluently?',
  struggleCards: [
    'What if I make a mistake?',
    'I know English, but I hesitate.',
    'How do I become confident?',
  ] as const,
  programsHeading: 'Communication Gym',
  gymEyebrow: 'INTRODUCING',
  gymTagline: 'Speak. Debate. Role-play. Grow.',
  gymPrice: '₹1,999',
  gymPriceUnit: '/ month',
  brandTagline: 'SPEAK · EXPRESS · GROW',
  brandFinalLine: 'Your voice. Your possibilities.',
} as const

/** Precomputed deterministic human-like typing schedule (320ms → 1360ms). */
export function buildTypingSchedule(text: string, startMs = 320, endMs = 1360): number[] {
  const weights = text.split('').map((ch, idx) => {
    if (ch === ' ') return 1.55
    if (ch === '?') return 1.8
    if (idx === 0) return 0.9
    // Slight deterministic rhythm variation
    return 0.8 + ((idx * 37) % 10) * 0.045
  })
  const totalWeight = weights.reduce((acc, w) => acc + w, 0)
  const span = endMs - startMs
  let cursor = startMs
  return weights.map(w => {
    cursor += (w / totalWeight) * span
    return Math.round(cursor)
  })
}

export const TYPING_SCHEDULE = buildTypingSchedule(STAGE_COPY.searchQuestion)

export function getSceneAtTime(ms: number): { scene: SceneDefinition; index: number } {
  const clamped = ((ms % TOTAL_DURATION) + TOTAL_DURATION) % TOTAL_DURATION
  for (let i = 0; i < SCENES.length; i++) {
    if (clamped >= SCENES[i].start && clamped < SCENES[i].end) {
      return { scene: SCENES[i], index: i }
    }
  }
  return { scene: SCENES[0], index: 0 }
}

export function getSceneDuration(id: SceneId): number {
  const def = SCENES.find(s => s.id === id)
  return def ? def.end - def.start : 3000
}
