import { useState } from 'react'
import { motion, useMotionValueEvent, type MotionValue } from 'motion/react'
import { PHILOSOPHY_ITEMS, SMOOTH_EASE } from '../motion.config'
import { PhilosophyCard } from '../elements/PhilosophyCard'
import { VoiceWaveform } from '../elements/VoiceWaveform'

interface PhilosophySceneProps {
  elapsedMV: MotionValue<number>
}

export function PhilosophyScene({ elapsedMV }: PhilosophySceneProps) {
  const [activeCard, setActiveCard] = useState<number>(-1)

  // Sequential click-highlight wave synced to Scene 05 (10700ms → 13700ms, 3.0s)
  useMotionValueEvent(elapsedMV, 'change', ms => {
    let next = -1
    if (ms >= 11250 && ms < 12000) next = 0
    else if (ms >= 12000 && ms < 12750) next = 1
    else if (ms >= 12750 && ms < 13500) next = 2
    if (next !== activeCard) setActiveCard(next)
  })

  return (
    <div className="vhm-scene vhm-scene-philosophy">
      <div className="vhm-radial-light" aria-hidden="true" />

      <motion.p
        className="vhm-scene-eyebrow-dark"
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: SMOOTH_EASE }}
      >
        OUR LEARNING PHILOSOPHY
      </motion.p>

      <div className="vhm-philosophy-grid">
        {PHILOSOPHY_ITEMS.map((item, idx) => (
          <PhilosophyCard
            key={item.id}
            item={item}
            index={idx}
            isActive={activeCard === idx}
          />
        ))}
      </div>

      <motion.div
        className="vhm-philosophy-wave"
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.55 }}
        transition={{ duration: 0.5, ease: SMOOTH_EASE }}
      >
        <VoiceWaveform
          elapsedMV={elapsedMV}
          amplitude={0.62}
          bars={28}
          tone="navy"
          height={28}
          layoutId="hero-shared-waveform"
        />
      </motion.div>
    </div>
  )
}
