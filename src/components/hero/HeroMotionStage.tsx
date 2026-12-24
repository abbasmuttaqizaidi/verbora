import { useRef } from 'react'
import { useInView, useReducedMotion } from 'motion/react'
import { useMotionTimeline } from './motion/hooks/useMotionTimeline'
import { MotionTimeline } from './motion/MotionTimeline'

interface HeroMotionStageProps {
  /** 'intro' = full-page borderless experience without controls; 'stage' = docked 4:3 looping stage with controls */
  variant?: 'intro' | 'stage'
  onIntroComplete?: () => void
  onBookDemo?: () => void
  exploreHref?: string
}

/**
 * Embedded cinematic presentation stage (full-page on initial intro,
 * docked 4:3 looping stage with controls after the intro finale).
 * Automatically pauses when scrolled out of view or when browser tab is hidden.
 */
export function HeroMotionStage({
  variant = 'stage',
  onIntroComplete,
  onBookDemo,
  exploreHref = '/#courses',
}: HeroMotionStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const isInViewport = useInView(stageRef, { amount: 0.2 })
  const reducedMotion = Boolean(useReducedMotion())
  const isIntro = variant === 'intro'

  const timeline = useMotionTimeline({
    isInViewport,
    reducedMotion,
    onSequenceComplete: isIntro ? onIntroComplete : undefined,
    completeAtMs: 16250,
  })

  return (
    <div
      ref={stageRef}
      className={`vhm-stage ${isIntro ? 'is-intro' : 'is-docked'}`}
      role="region"
      aria-label="VERBORA communication journey animation"
    >
      <MotionTimeline
        timeline={timeline}
        reducedMotion={reducedMotion}
        showControls={!isIntro}
        showFinaleHeroCopy={isIntro}
        onBookDemo={onBookDemo}
        exploreHref={exploreHref}
      />
    </div>
  )
}
