/**
 * Temporary centralized design tokens for the /experience prototype.
 * Isolated from production styles so palette, lighting, and typography
 * can evolve freely without affecting existing routes.
 */
export const EXPERIENCE_TOKENS = {
  colors: {
    bgCanvas: '#f7f4ee', // Warm editorial ivory
    bgElevated: '#fcfaf6',
    surfaceCard: '#ffffff',
    inkPrimary: '#141c2b', // Deep architectural slate ink
    inkSecondary: '#445066',
    inkMuted: '#6a768b',
    borderHairline: 'rgba(20, 28, 43, 0.10)',
    borderStrong: 'rgba(20, 28, 43, 0.18)',
    accentPrimary: '#1b4d89', // Restrained deep architectural cobalt
    accentSoft: 'rgba(27, 77, 137, 0.08)',
    accentWarm: '#a67b3b', // Subtle brushed bronze
  },
  sculpture: {
    segmentCount: 28,
    ceramicColor: '#f3efe6',
    ceramicWarmColor: '#ebe4d6',
    ceramicRoughness: 0.42,
    ceramicClearcoat: 0.18,
    accentColor: '#1b4d89',
    bronzeColor: '#a87d3d',
    spineColor: '#d7cfc0',
  },
} as const

export type ExperienceChapterId = 'home' | 'about' | 'trainer'

export interface ExperienceChapterMeta {
  id: ExperienceChapterId
  number: string
  label: string
  subtitle: string
  progressRange: [number, number]
}

/**
 * Initial prototype scope: strictly Chapters 01–03 (Home, About Us, Trainer).
 * Chapters 04–07 (Courses, Contest, Success Stories, Contact) follow after prototype review.
 */
export const EXPERIENCE_CHAPTERS: ExperienceChapterMeta[] = [
  {
    id: 'home',
    number: '01',
    label: 'Home',
    subtitle: 'Voice & Confidence',
    progressRange: [0, 0.33],
  },
  {
    id: 'about',
    number: '02',
    label: 'About Us',
    subtitle: 'Hesitation to Clarity',
    progressRange: [0.33, 0.68],
  },
  {
    id: 'trainer',
    number: '03',
    label: 'Trainer',
    subtitle: 'Master Mentorship',
    progressRange: [0.68, 1.0],
  },
]
