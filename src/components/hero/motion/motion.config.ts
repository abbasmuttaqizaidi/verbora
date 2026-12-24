import type { PhilosophyItem, ProgramItem, SceneDefinition, SceneId } from './motion.types'

/**
 * Centralized master timeline configuration (20s seamless loop).
 * Edit scene boundaries, copy, and easing curves here without touching scene logic.
 */
export const SCENES: readonly SceneDefinition[] = [
  { id: 'search', start: 0, end: 3200, theme: 'light', label: 'The question' },
  { id: 'struggle', start: 3200, end: 5200, theme: 'light', label: 'The struggle' },
  { id: 'programs', start: 5200, end: 7700, theme: 'light', label: 'Communication Gym' },
  { id: 'realization', start: 7700, end: 10700, theme: 'light', label: 'The realization' },
  { id: 'philosophy', start: 10700, end: 13700, theme: 'light', label: 'Speak. Express. Grow.' },
  { id: 'brand', start: 13700, end: 16700, theme: 'light', label: 'VERBORA' },
] as const

export const TOTAL_DURATION = 16700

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
  realizationLine1: "Fluency isn't just about knowing English.",
  realizationLine2Prefix: "It's about speaking with",
  realizationLine2Accent: 'confidence.',
  programsHeading: 'Communication Gym',
  gymEyebrow: 'INTRODUCING',
  gymTagline: 'Speak. Debate. Role-play. Grow.',
  gymPrice: '₹1,999',
  gymPriceUnit: '/ month',
  brandTagline: 'SPEAK · EXPRESS · GROW',
  brandFinalLine: 'Your voice. Your possibilities.',
} as const

export const PHILOSOPHY_ITEMS: readonly PhilosophyItem[] = [
  { id: 'speak', title: 'Speak', description: 'Find your fluency.' },
  { id: 'express', title: 'Express', description: 'Communicate with clarity.' },
  { id: 'grow', title: 'Grow', description: 'Build lasting confidence.' },
] as const

export const PROGRAM_ITEMS: readonly ProgramItem[] = [
  { id: 'spoken-english', name: 'Spoken English', icon: 'messages' },
  { id: 'business-english', name: 'Business English', icon: 'briefcase' },
  { id: 'public-speaking', name: 'Public Speaking', icon: 'mic' },
  { id: 'interview-preparation', name: 'Interview Preparation', icon: 'users' },
  { id: 'personality-development', name: 'Personality Development', icon: 'calendar' },
  {
    id: 'communication-gym',
    name: 'Communication Gym',
    subtitle: '3 days per week · 6–8 members per batch',
    icon: 'mic',
    featured: true,
  },
] as const

/** Precomputed deterministic human-like typing schedule (500ms → 2500ms). */
export function buildTypingSchedule(text: string, startMs = 500, endMs = 2500): number[] {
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
