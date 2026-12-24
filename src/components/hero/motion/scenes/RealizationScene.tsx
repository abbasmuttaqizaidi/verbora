import { useState } from 'react'
import { AnimatePresence, motion, useMotionValueEvent, type MotionValue } from 'motion/react'
import { SMOOTH_EASE, STAGE_COPY } from '../motion.config'
import { AnimatedTypography } from '../elements/AnimatedTypography'
import { VoiceWaveform } from '../elements/VoiceWaveform'

interface RealizationSceneProps {
  elapsedMV: MotionValue<number>
}

export function RealizationScene({ elapsedMV }: RealizationSceneProps) {
  const [phase, setPhase] = useState<1 | 2>(1)

  // Exact 1.5s Line 1 (7700–9200ms) + 1.5s Line 2 (9200–10700ms) with identical animation
  useMotionValueEvent(elapsedMV, 'change', ms => {
    const next: 1 | 2 = ms >= 9200 ? 2 : 1
    if (next !== phase) setPhase(next)
  })

  return (
    <div className="vhm-scene vhm-scene-realization">
      <div className="vhm-radial-light" aria-hidden="true" />

      <div className="vhm-realization-copy">
        <AnimatePresence mode="sync" initial={false}>
          {phase === 1 ? (
            <motion.div
              key="realization-l1"
              className="vhm-realization-line-box"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              <AnimatedTypography
                text={STAGE_COPY.realizationLine1}
                startDelay={0}
                wordStagger={0.04}
                show={true}
                className="vhm-realization-l1"
              />
            </motion.div>
          ) : (
            <motion.div
              key="realization-l2"
              className="vhm-realization-line-box"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: SMOOTH_EASE }}
            >
              <AnimatedTypography
                text={`${STAGE_COPY.realizationLine2Prefix} ${STAGE_COPY.realizationLine2Accent}`}
                accentWord="confidence"
                startDelay={0}
                wordStagger={0.04}
                show={true}
                className="vhm-realization-l2"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <motion.div
        className="vhm-realization-wave"
        initial={{ opacity: 0, y: 14, scale: 0.92 }}
        animate={{ opacity: phase === 2 ? 0.95 : 0.48, y: 0, scale: 1 }}
        transition={{ duration: 0.65, ease: SMOOTH_EASE }}
      >
        <VoiceWaveform
          elapsedMV={elapsedMV}
          amplitude={phase === 2 ? 0.92 : 0.38}
          bars={30}
          tone="navy"
          height={44}
          layoutId="hero-shared-waveform"
        />
      </motion.div>
    </div>
  )
}
