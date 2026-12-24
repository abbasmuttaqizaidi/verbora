import { motion, useTransform, type MotionValue } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { SMOOTH_EASE, SOFT_SPRING } from '../motion.config'

interface ConversationBubbleProps {
  text: string
  index: number
  elapsedMV: MotionValue<number>
  converging: boolean
}

const ENTRY_OFFSETS = [
  { x: -34, y: 14, scale: 0.95 },
  { x: 34, y: -6, scale: 0.92 },
  { x: 0, y: 30, scale: 0.94 },
] as const

const CONVERGE_OFFSETS = [
  { x: 24, y: 20, scale: 0.88 },
  { x: -24, y: 6, scale: 0.88 },
  { x: 0, y: -22, scale: 0.88 },
] as const

/**
 * Staggered floating learner-struggle card driven by the master elapsed clock
 * so floating pauses cleanly whenever the master timeline pauses.
 */
export function ConversationBubble({
  text,
  index,
  elapsedMV,
  converging,
}: ConversationBubbleProps) {
  const entry = ENTRY_OFFSETS[index] ?? ENTRY_OFFSETS[0]
  const converge = CONVERGE_OFFSETS[index] ?? CONVERGE_OFFSETS[0]
  const phase = index * 1.9

  const floatY = useTransform(elapsedMV, ms => Math.sin(ms * 0.0021 + phase) * 3.5)

  return (
    <motion.div
      className={`vhm-struggle-card is-pos-${index}`}
      style={{ y: floatY }}
      initial={{ opacity: 0, x: entry.x, y: entry.y, scale: entry.scale }}
      animate={
        converging
          ? { opacity: 0, x: converge.x, y: converge.y, scale: converge.scale }
          : { opacity: 1, x: 0, y: 0, scale: 1 }
      }
      exit={{ opacity: 0, scale: 0.86 }}
      transition={
        converging
          ? { duration: 0.28, ease: SMOOTH_EASE }
          : { ...SOFT_SPRING, delay: index * 0.08 }
      }
      aria-hidden="true"
    >
      <span className="vhm-struggle-icon">
        <MessageCircle size={14} strokeWidth={2} />
      </span>
      <span className="vhm-struggle-copy">{text}</span>
    </motion.div>
  )
}
