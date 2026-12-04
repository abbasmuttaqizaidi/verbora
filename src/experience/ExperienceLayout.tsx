import { useCallback, useEffect, useRef, useState } from 'react'
import type { ExperienceChapterId } from './designTokens'
import { PersistentScene } from './PersistentScene'
import { ScrollController } from './ScrollController'
import { ChapterNavigation } from './ChapterNavigation'
import { ChapterContent } from './ChapterContent'
import '../styles/experience.css'
import type {
  ContestConfig,
  Course,
  CourseId,
  StudentRatingImage,
  TrainerProfile,
} from '../types/database'

export interface ExperienceLayoutProps {
  studentRatingImages: StudentRatingImage[]
  contestConfig: ContestConfig
  trainerProfile: TrainerProfile
  courses: Course[]
  DemoModal: React.ComponentType<{
    open: boolean
    onClose: () => void
    defaultCourse?: CourseId
    mode?: 'demo' | 'comm-gym'
  }>
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return reduced
}

function useMobileAndCapability(): { isMobile: boolean; isLowPower: boolean } {
  const [isMobile, setIsMobile] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false
    return window.matchMedia('(max-width: 900px)').matches
  })

  const [isLowPower] = useState(() => {
    if (typeof navigator === 'undefined') return false
    const nav = navigator as Navigator & {
      deviceMemory?: number
      connection?: { saveData?: boolean }
    }
    const lowCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency <= 4
    const lowMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory <= 4
    const saveData = Boolean(nav.connection?.saveData)
    return lowCores || lowMemory || saveData
  })

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return
    const mq = window.matchMedia('(max-width: 900px)')
    const onChange = () => setIsMobile(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return { isMobile, isLowPower }
}

export default function ExperienceLayout({
  studentRatingImages,
  contestConfig,
  trainerProfile,
  courses,
  DemoModal,
}: ExperienceLayoutProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const scrollProgressRef = useRef(0)
  const pointerRef = useRef({ x: 0, y: 0 })
  const progressIndicatorRef = useRef<HTMLDivElement | null>(null)
  const clarityBarRef = useRef<HTMLDivElement | null>(null)

  const [activeChapter, setActiveChapter] = useState<ExperienceChapterId>('home')
  const [demoModalOpen, setDemoModalOpen] = useState(false)
  const reducedMotion = usePrefersReducedMotion()
  const { isMobile, isLowPower } = useMobileAndCapability()

  const handleOpenDemo = useCallback(() => {
    setDemoModalOpen(true)
  }, [])

  const handleSelectChapter = useCallback(
    (chapterId: ExperienceChapterId) => {
      const target = containerRef.current?.querySelector<HTMLElement>(
        `[data-exp-chapter="${chapterId}"]`,
      )
      if (!target) return
      target.scrollIntoView({
        behavior: reducedMotion ? 'auto' : 'smooth',
        block: 'start',
      })
      setActiveChapter(chapterId)
    },
    [reducedMotion],
  )

  useEffect(() => {
    if (reducedMotion) return
    const onPointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      const ny = (event.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
      pointerRef.current.x = Math.max(-1, Math.min(1, nx))
      pointerRef.current.y = Math.max(-1, Math.min(1, ny))
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })
    return () => window.removeEventListener('pointermove', onPointerMove)
  }, [reducedMotion])

  return (
    <div ref={containerRef} className="exp-root">
      {/* Single persistent 3D canvas mounted across Chapters 01–03 */}
      <PersistentScene
        scrollProgressRef={scrollProgressRef}
        pointerRef={pointerRef}
        reducedMotion={reducedMotion}
        isMobile={isMobile}
        isLowPower={isLowPower}
      />

      {/* Scroll-linked GSAP choreography & chapter state */}
      <ScrollController
        containerRef={containerRef}
        scrollProgressRef={scrollProgressRef}
        progressIndicatorRef={progressIndicatorRef}
        clarityBarRef={clarityBarRef}
        onActiveChapterChange={setActiveChapter}
        reducedMotion={reducedMotion}
      />

      {/* Minimal editorial chapter navigation & course quick-search */}
      <ChapterNavigation
        activeChapter={activeChapter}
        onSelectChapter={handleSelectChapter}
        onOpenDemo={handleOpenDemo}
        courses={courses}
        progressIndicatorRef={progressIndicatorRef}
      />

      {/* 3-Chapter Prototype Content: Home -> About Us -> Trainer */}
      <ChapterContent
        studentRatingImages={studentRatingImages}
        contestConfig={contestConfig}
        trainerProfile={trainerProfile}
        clarityBarRef={clarityBarRef}
        onOpenDemo={handleOpenDemo}
        onSelectChapter={handleSelectChapter}
      />

      <DemoModal
        open={demoModalOpen}
        onClose={() => setDemoModalOpen(false)}
        mode="demo"
      />
    </div>
  )
}
