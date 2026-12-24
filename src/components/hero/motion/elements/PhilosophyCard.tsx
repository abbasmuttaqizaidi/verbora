import { motion } from 'motion/react'
import { MessageCircle, Mic, TrendingUp } from 'lucide-react'
import { SMOOTH_EASE, SOFT_SPRING } from '../motion.config'
import type { PhilosophyItem } from '../motion.types'

interface PhilosophyCardProps {
  item: PhilosophyItem
  index: number
  isActive?: boolean
}

function SpeakGlyph() {
  return (
    <div className="vhm-glyph vhm-glyph-speak" aria-hidden="true">
      <motion.span
        className="vhm-glyph-bubble is-back"
        initial={{ opacity: 0, scale: 0.72, x: 8 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        transition={{ duration: 0.45, delay: 0.2, ease: SMOOTH_EASE }}
      />
      <motion.span
        className="vhm-glyph-bubble is-front"
        initial={{ opacity: 0, scale: 0.78, x: -6 }}
        animate={{ opacity: 1, scale: 1, x: 0 }}
        transition={{ duration: 0.45, delay: 0.34, ease: SMOOTH_EASE }}
      >
        <MessageCircle size={18} strokeWidth={1.9} />
      </motion.span>
    </div>
  )
}

function ExpressGlyph() {
  return (
    <div className="vhm-glyph vhm-glyph-express" aria-hidden="true">
      <Mic size={20} strokeWidth={1.9} />
      <svg width="26" height="18" viewBox="0 0 26 18" fill="none">
        {[
          { x: 2, h: 8, d: 0.25 },
          { x: 8, h: 14, d: 0.33 },
          { x: 14, h: 11, d: 0.41 },
          { x: 20, h: 16, d: 0.49 },
        ].map(bar => (
          <motion.rect
            key={bar.x}
            x={bar.x}
            y={(18 - bar.h) / 2}
            width="3"
            height={bar.h}
            rx="1.5"
            fill="#075bb9"
            initial={{ scaleY: 0.2, opacity: 0.4 }}
            animate={{ scaleY: [0.3, 1, 0.72], opacity: 1 }}
            transition={{
              duration: 0.65,
              delay: bar.d,
              ease: SMOOTH_EASE,
            }}
            style={{ transformOrigin: `${bar.x + 1.5}px 9px` }}
          />
        ))}
      </svg>
    </div>
  )
}

function GrowGlyph() {
  return (
    <div className="vhm-glyph vhm-glyph-grow" aria-hidden="true">
      <TrendingUp size={18} strokeWidth={1.9} className="vhm-grow-icon" />
      <svg width="42" height="22" viewBox="0 0 42 22" fill="none">
        <motion.path
          d="M2 18L14 11L23 14L39 4"
          stroke="#075bb9"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0, opacity: 0.2 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.75, delay: 0.35, ease: SMOOTH_EASE }}
        />
      </svg>
    </div>
  )
}

export function PhilosophyCard({ item, index, isActive = false }: PhilosophyCardProps) {
  return (
    <motion.div
      layoutId={`philosophy-card-${item.id}`}
      className={`vhm-philosophy-card ${isActive ? 'is-active' : ''}`}
      initial={{ opacity: 0, y: 20, scale: 0.94 }}
      animate={
        isActive
          ? { opacity: 1, y: -4, scale: [1, 0.955, 1.035] }
          : { opacity: 1, y: 0, scale: 1 }
      }
      exit={{ opacity: 0, y: -12, scale: 0.94 }}
      transition={
        isActive
          ? {
              scale: { duration: 0.42, times: [0, 0.28, 1], ease: SMOOTH_EASE },
              y: { duration: 0.34, ease: SMOOTH_EASE },
            }
          : { ...SOFT_SPRING, delay: index * 0.14 }
      }
    >
      {isActive && (
        <motion.span
          key={`ripple-${item.id}`}
          className="vhm-philosophy-ripple"
          initial={{ opacity: 0.55, scale: 0.94 }}
          animate={{ opacity: 0, scale: 1.045 }}
          transition={{ duration: 0.55, ease: SMOOTH_EASE }}
          aria-hidden="true"
        />
      )}

      <div className="vhm-philosophy-icon-box">
        {item.id === 'speak' && <SpeakGlyph />}
        {item.id === 'express' && <ExpressGlyph />}
        {item.id === 'grow' && <GrowGlyph />}
      </div>
      <div className="vhm-philosophy-card-copy">
        <h3>{item.title}</h3>
        <p>{item.description}</p>
      </div>
    </motion.div>
  )
}
