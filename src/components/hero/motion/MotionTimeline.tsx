import { useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent } from 'motion/react'
import { SCENES, SMOOTH_EASE } from './motion.config'
import type { MotionTimelineController } from './hooks/useMotionTimeline'
import { SearchScene } from './scenes/SearchScene'
import { StruggleScene } from './scenes/StruggleScene'
import { RealizationScene } from './scenes/RealizationScene'
import { PhilosophyScene } from './scenes/PhilosophyScene'
import { ProgramsScene } from './scenes/ProgramsScene'
import { BrandRevealScene } from './scenes/BrandRevealScene'
import { MotionControls } from './MotionControls'

interface MotionTimelineProps {
  timeline: MotionTimelineController
  reducedMotion: boolean
  /** Hide playback controls during full-page initial intro */
  showControls?: boolean
  /** Render the centered Hero copy + CTAs inside Scene 06 during the initial intro */
  showFinaleHeroCopy?: boolean
  onBookDemo?: () => void
  exploreHref?: string
}

/**
 * Coordinates continuous background transitions (light ↔ deep navy)
 * and renders the active storytelling scene inside a single shared composition.
 */
export function MotionTimeline({
  timeline,
  reducedMotion,
  showControls = true,
  showFinaleHeroCopy = false,
  onBookDemo,
  exploreHref = '/#courses',
}: MotionTimelineProps) {
  const { activeScene, activeIndex, isPlaying, elapsedMV, progressMV, togglePlay, replay } = timeline
  const [closingToLight, setClosingToLight] = useState(false)

  useMotionValueEvent(elapsedMV, 'change', ms => {
    const shouldClose = ms >= 16250
    if (shouldClose !== closingToLight) setClosingToLight(shouldClose)
  })

  const currentTheme = SCENES[activeIndex]?.theme ?? 'light'
  const showNavyBg = currentTheme === 'navy' && !closingToLight

  return (
    <>
      {/* Continuous smooth background theme crossfade */}
      <motion.div
        className="vhm-stage-bg is-light"
        initial={{ opacity: showNavyBg ? 0 : 1 }}
        animate={{ opacity: showNavyBg ? 0 : 1 }}
        transition={{ duration: 0.65, ease: SMOOTH_EASE }}
        aria-hidden="true"
      />
      <motion.div
        className="vhm-stage-bg is-navy"
        initial={{ opacity: showNavyBg ? 1 : 0 }}
        animate={{ opacity: showNavyBg ? 1 : 0 }}
        transition={{ duration: 0.65, ease: SMOOTH_EASE }}
        aria-hidden="true"
      />

      {/* Subtle architectural grid (barely perceptible) */}
      <div
        className={`vhm-stage-grid ${showNavyBg ? 'is-navy' : 'is-light'}`}
        aria-hidden="true"
      />

      {/* Accessible concise description — never announces typed characters */}
      <p className="vhm-sr-only">
        Animated visual story illustrating the journey from hesitating in English to building
        speaking confidence through VERBORA&apos;s philosophy of Speak, Express, and Grow, its core
        communication programs including Communication Gym, and the VERBORA brand.
      </p>

      <div className="vhm-stage-layers">
        <AnimatePresence mode="sync" initial={false}>
          {activeScene === 'search' && (
            <motion.div
              key="scene-search"
              className="vhm-scene-slot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            >
              <SearchScene elapsedMV={elapsedMV} />
            </motion.div>
          )}

          {activeScene === 'struggle' && (
            <motion.div
              key="scene-struggle"
              className="vhm-scene-slot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              <StruggleScene elapsedMV={elapsedMV} />
            </motion.div>
          )}

          {activeScene === 'realization' && (
            <motion.div
              key="scene-realization"
              className="vhm-scene-slot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              <RealizationScene elapsedMV={elapsedMV} />
            </motion.div>
          )}

          {activeScene === 'philosophy' && (
            <motion.div
              key="scene-philosophy"
              className="vhm-scene-slot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              <PhilosophyScene elapsedMV={elapsedMV} />
            </motion.div>
          )}

          {activeScene === 'programs' && (
            <motion.div
              key="scene-programs"
              className="vhm-scene-slot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22, ease: SMOOTH_EASE }}
            >
              <ProgramsScene elapsedMV={elapsedMV} />
            </motion.div>
          )}

          {activeScene === 'brand' && (
            <motion.div
              key="scene-brand"
              className="vhm-scene-slot"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.26, ease: SMOOTH_EASE }}
            >
              <BrandRevealScene
                elapsedMV={elapsedMV}
                reducedMotion={reducedMotion && !timeline.hasStartedManualPlayback}
                showHeroCopy={showFinaleHeroCopy}
                onBookDemo={onBookDemo}
                exploreHref={exploreHref}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {showControls && (
        <MotionControls
          isPlaying={isPlaying}
          isNavy={showNavyBg}
          progressMV={progressMV}
          onTogglePlay={togglePlay}
          onReplay={replay}
        />
      )}
    </>
  )
}
