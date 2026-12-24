export type SceneId =
  | 'search'
  | 'struggle'
  | 'realization'
  | 'philosophy'
  | 'programs'
  | 'brand'

export interface SceneDefinition {
  id: SceneId
  start: number
  end: number
  theme: 'light' | 'navy'
  label: string
}

export interface TimelineSnapshot {
  activeScene: SceneId
  activeIndex: number
  isPlaying: boolean
  isUserPaused: boolean
  isInViewport: boolean
  isTabVisible: boolean
}

export interface ProgramItem {
  id: string
  name: string
  icon: 'messages' | 'briefcase' | 'mic' | 'users' | 'calendar'
  subtitle?: string
  featured?: boolean
}

export interface PhilosophyItem {
  id: 'speak' | 'express' | 'grow'
  title: string
  description: string
}
