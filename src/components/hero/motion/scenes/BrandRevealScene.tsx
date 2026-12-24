import { useState } from 'react'
import { motion, useMotionValueEvent, type MotionValue } from 'motion/react'
import { SMOOTH_EASE, STAGE_COPY } from '../motion.config'
import { VoiceWaveform } from '../elements/VoiceWaveform'
import { HeroContent } from '../../HeroContent'

interface BrandRevealSceneProps {
  elapsedMV: MotionValue<number>
  reducedMotion?: boolean
  /**
   * When true (Phase 1 full-page intro finale), reveals the exact centered Hero copy + CTAs
   * with a shared `layoutId` so it physically glides to the left column after the intro finishes.
   * When false (Phase 2 docked 4:3 loop), shows the clean official VERBORA logo reveal.
   */
  showHeroCopy?: boolean
  onBookDemo?: () => void
  exploreHref?: string
}

export function BrandRevealScene({
  elapsedMV,
  reducedMotion = false,
  showHeroCopy = false,
  onBookDemo,
  exploreHref = '/#courses',
}: BrandRevealSceneProps) {
  const [settling, setSettling] = useState(reducedMotion)
  const [loopOut, setLoopOut] = useState(false)

  useMotionValueEvent(elapsedMV, 'change', ms => {
    if (reducedMotion) return
    const nextSettle = ms >= 14550
    if (nextSettle !== settling) setSettling(nextSettle)
    // In intro finale we hand off straight to Phase 2 via smooth GPU cascade (no fade-to-blank)
    if (!showHeroCopy) {
      const nextLoop = ms >= 16420
      if (nextLoop !== loopOut) setLoopOut(nextLoop)
    }
  })

  if (showHeroCopy && onBookDemo) {
    return (
      <div className="vhm-scene vhm-scene-brand vhm-scene-hero-finale">
        <div className="vhm-radial-light" aria-hidden="true" />

        <motion.div
          className="vhm-brand-wave vhm-finale-wave"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: settling ? 0.28 : 0.72, scale: 1 }}
          transition={{ duration: 0.6, ease: SMOOTH_EASE }}
        >
          <VoiceWaveform
            elapsedMV={elapsedMV}
            amplitude={settling ? 0.16 : 0.68}
            bars={32}
            tone="navy"
            height={36}
            layoutId="hero-shared-waveform"
          />
        </motion.div>

        <div
          className="vhm-finale-copy-wrap"
          onClick={e => e.stopPropagation()}
        >
          <HeroContent
            onBookDemo={onBookDemo}
            exploreHref={exploreHref}
            centered={true}
          />
        </div>
      </div>
    )
  }

  return (
    <motion.div
      className="vhm-scene vhm-scene-brand"
      animate={loopOut ? { opacity: 0 } : { opacity: 1 }}
      transition={{ duration: 0.55, ease: SMOOTH_EASE }}
    >
      <div className="vhm-radial-light" aria-hidden="true" />

      <motion.div
        className="vhm-brand-wave"
        initial={reducedMotion ? { opacity: 0.3 } : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: settling ? 0.28 : 0.85, scale: 1 }}
        transition={{ duration: 0.65, ease: SMOOTH_EASE }}
      >
        <VoiceWaveform
          elapsedMV={elapsedMV}
          amplitude={settling ? 0.16 : 0.78}
          bars={32}
          tone="navy"
          height={42}
          layoutId="hero-shared-waveform"
        />
      </motion.div>

      <motion.div
        className="vhm-brand-logo-wrap"
        initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.65, delay: reducedMotion ? 0 : 0.45, ease: SMOOTH_EASE }}
      >
        <img
          src="/assets/verbora-navbar-logo.png"
          alt="VERBORA"
          className="vhm-brand-logo"
        />
      </motion.div>

      <motion.p
        className="vhm-brand-tagline"
        initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: reducedMotion ? 0 : 0.75, ease: SMOOTH_EASE }}
      >
        {STAGE_COPY.brandTagline}
      </motion.p>

      <motion.p
        className="vhm-brand-final"
        initial={reducedMotion ? { opacity: 1, y: 0 } : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.58, delay: reducedMotion ? 0 : 1.05, ease: SMOOTH_EASE }}
      >
        {STAGE_COPY.brandFinalLine}
      </motion.p>
    </motion.div>
  )
}
