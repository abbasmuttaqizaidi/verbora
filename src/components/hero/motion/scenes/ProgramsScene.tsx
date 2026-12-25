import { useState } from 'react'
import { motion, useMotionValueEvent, type MotionValue } from 'motion/react'
import { getSceneBounds, SMOOTH_EASE, SOFT_SPRING, STAGE_COPY } from '../motion.config'

interface ProgramsSceneProps {
  elapsedMV: MotionValue<number>
}

const TAGLINE_WORDS = ['Speak.', 'Debate.', 'Role-play.', 'Grow.'] as const

/**
 * Scene 03 — Smooth, GPU-only cinematic introduction of Communication Gym (1.75s).
 * Strictly animates `transform` and `opacity` (zero animated blur filters) for 60–120fps polish.
 */
export function ProgramsScene({ elapsedMV }: ProgramsSceneProps) {
  const [exiting, setExiting] = useState(false)
  const { end } = getSceneBounds('programs')

  // Begin zoom-out exit 250ms before the scene ends.
  useMotionValueEvent(elapsedMV, 'change', ms => {
    const next = ms >= end - 250
    if (next !== exiting) setExiting(next)
  })

  return (
    <div className="vhm-scene vhm-scene-programs vhm-scene-gym-intro">
      {/* Subtle radial spotlight bloom synced to zoom */}
      <motion.div
        className="vhm-gym-halo"
        initial={{ opacity: 0, scale: 0.72 }}
        animate={
          exiting
            ? { opacity: 0, scale: 1.3 }
            : { opacity: [0, 1, 0.86], scale: [0.72, 1.06, 1.12] }
        }
        transition={{ duration: exiting ? 0.25 : 1.45, ease: SMOOTH_EASE }}
        aria-hidden="true"
      />

      {/* Two concentric GPU-only expanding hairline rings */}
      <motion.span
        className="vhm-gym-ring"
        initial={{ opacity: 0, scale: 0.62 }}
        animate={exiting ? { opacity: 0, scale: 1.48 } : { opacity: [0, 0.42, 0], scale: [0.62, 1.24, 1.48] }}
        transition={{ duration: exiting ? 0.24 : 1.25, delay: 0.06, ease: SMOOTH_EASE }}
        aria-hidden="true"
      />
      <motion.span
        className="vhm-gym-ring is-secondary"
        initial={{ opacity: 0, scale: 0.54 }}
        animate={exiting ? { opacity: 0, scale: 1.42 } : { opacity: [0, 0.3, 0], scale: [0.54, 1.12, 1.38] }}
        transition={{ duration: exiting ? 0.24 : 1.25, delay: 0.22, ease: SMOOTH_EASE }}
        aria-hidden="true"
      />

      {/* Main lockup: smooth zoom-in → breathing settle → gentle zoom-out */}
      <motion.div
        className="vhm-gym-intro-lockup"
        initial={{ opacity: 0, scale: 0.86 }}
        animate={
          exiting
            ? { opacity: 0, scale: 1.16 }
            : { opacity: 1, scale: [0.86, 1.0, 1.04] }
        }
        transition={
          exiting
            ? { duration: 0.25, ease: SMOOTH_EASE }
            : {
                opacity: { duration: 0.3, ease: SMOOTH_EASE },
                scale: { duration: 1.45, times: [0, 0.36, 1], ease: SMOOTH_EASE },
              }
        }
      >
        <motion.p
          className="vhm-gym-intro-eyebrow"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: 0.03, ease: SMOOTH_EASE }}
        >
          {STAGE_COPY.gymEyebrow}
        </motion.p>

        <h3 className="vhm-gym-intro-title">
          <span className="vhm-gym-word-mask">
            <motion.span
              className="vhm-gym-word-main"
              initial={{ opacity: 0, y: '105%' }}
              animate={{ opacity: 1, y: '0%' }}
              transition={{ duration: 0.38, delay: 0.06, ease: SMOOTH_EASE }}
            >
              Communication
            </motion.span>
          </span>
          <motion.span
            className="vhm-gym-word-accent"
            initial={{ opacity: 0, scale: 0.84, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ ...SOFT_SPRING, delay: 0.16 }}
          >
            Gym
            <motion.span
              className="vhm-gym-accent-sheen"
              initial={{ x: '-140%', opacity: 0 }}
              animate={{ x: '160%', opacity: [0, 0.75, 0] }}
              transition={{ duration: 0.62, delay: 0.42, ease: SMOOTH_EASE }}
              aria-hidden="true"
            />
          </motion.span>
        </h3>

        <motion.div
          className="vhm-gym-intro-divider"
          initial={{ opacity: 0, scaleX: 0 }}
          animate={{ opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.38, delay: 0.24, ease: SMOOTH_EASE }}
          aria-hidden="true"
        >
          <span className="vhm-gym-divider-dot" />
          <span className="vhm-gym-intro-line" />
          <span className="vhm-gym-divider-dot" />
        </motion.div>

        <p className="vhm-gym-intro-tagline" aria-label={STAGE_COPY.gymTagline}>
          {TAGLINE_WORDS.map((word, idx) => (
            <motion.span
              key={word}
              className="vhm-gym-tag-word"
              initial={{ opacity: 0, y: 9 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.28,
                delay: 0.3 + idx * 0.08,
                ease: SMOOTH_EASE,
              }}
            >
              {word}
            </motion.span>
          ))}
        </p>

        <motion.div
          className="vhm-gym-price"
          initial={{ opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ ...SOFT_SPRING, delay: 0.46 }}
        >
          <strong>{STAGE_COPY.gymPrice}</strong>
          <span>{STAGE_COPY.gymPriceUnit}</span>
        </motion.div>
      </motion.div>
    </div>
  )
}
