import { useRef, useState } from 'react'
import { AnimatePresence, motion, useInView, useReducedMotion } from 'motion/react'
import { ArrowRight } from 'lucide-react'
import { useMotionTimeline } from './motion/hooks/useMotionTimeline'
import { MotionTimeline } from './motion/MotionTimeline'
import { INTRO_COMPLETE_AT_MS, SMOOTH_EASE } from './motion/motion.config'

interface HeroMotionStageProps {
  /** 'intro' = full-page borderless experience; 'stage' = docked frameless looping canvas (no controls) */
  variant?: 'intro' | 'stage'
  onIntroComplete?: () => void
  onBookDemo?: () => void
  exploreHref?: string
  knowMoreHref?: string
}

/**
 * Embedded cinematic presentation stage (full-page on initial intro,
 * docked frameless looping stage after the intro finale, without video player controls).
 * Pauses cleanly when scrolled out of view, tab is hidden, or hovered in docked mode.
 */
export function HeroMotionStage({
  variant = 'stage',
  onIntroComplete,
  onBookDemo,
  exploreHref = '/#courses',
  knowMoreHref = '/#communication-gym',
}: HeroMotionStageProps) {
  const stageRef = useRef<HTMLDivElement | null>(null)
  const isInViewport = useInView(stageRef, { amount: 0.2 })
  const reducedMotion = Boolean(useReducedMotion())
  const isIntro = variant === 'intro'
  const [isHovered, setIsHovered] = useState(false)

  const timeline = useMotionTimeline({
    isInViewport,
    reducedMotion,
    isHoverPaused: !isIntro && isHovered,
    onSequenceComplete: isIntro ? onIntroComplete : undefined,
    completeAtMs: INTRO_COMPLETE_AT_MS,
  })

  return (
    <div
      ref={stageRef}
      className={`vhm-stage ${isIntro ? 'is-intro' : 'is-docked'} ${isHovered && !isIntro ? 'is-hovered' : ''}`}
      role="region"
      aria-label="VERBORA communication journey animation"
      onMouseEnter={!isIntro ? () => setIsHovered(true) : undefined}
      onMouseLeave={!isIntro ? () => setIsHovered(false) : undefined}
      onFocus={!isIntro ? () => setIsHovered(true) : undefined}
      onBlur={
        !isIntro
          ? e => {
              if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
                setIsHovered(false)
              }
            }
          : undefined
      }
    >
      <MotionTimeline
        timeline={timeline}
        reducedMotion={reducedMotion}
        showFinaleHeroCopy={isIntro}
        onBookDemo={onBookDemo}
        exploreHref={exploreHref}
      />

      {!isIntro && (
        <AnimatePresence>
          {isHovered && (
            <motion.div
              key="vhm-hover-overlay"
              className="vhm-hover-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              <motion.a
                href={knowMoreHref}
                className="vhm-btn-primary vhm-hover-cta"
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 6, scale: 0.96 }}
                transition={{ duration: 0.26, ease: SMOOTH_EASE }}
              >
                <span>Know More</span>
                <ArrowRight size={16} strokeWidth={2.2} />
              </motion.a>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {isIntro && (
        <div className="vhm-intro-progress" aria-hidden="true">
          <motion.span
            className="vhm-intro-progress-fill"
            style={{ scaleX: timeline.progressMV }}
          />
        </div>
      )}
    </div>
  )
}
