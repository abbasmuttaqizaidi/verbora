import { motion, useTransform, type MotionValue } from 'motion/react'
import { MessageCircle } from 'lucide-react'
import { SMOOTH_EASE } from '../motion.config'

interface ConversationBubbleProps {
  text: string
  index: number
  elapsedMV: MotionValue<number>
  converging: boolean
}

const ENTRY_OFFSETS = [
  { x: -26, y: 12, scale: 0.96 },
  { x: 26, y: 8, scale: 0.95 },
  { x: 0, y: 20, scale: 0.96 },
] as const

const CONVERGE_OFFSETS = [
  { x: 20, y: 16, scale: 0.9 },
  { x: -20, y: 4, scale: 0.9 },
  { x: 0, y: -18, scale: 0.9 },
] as const

/**
 * Staggered floating learner-struggle card driven by the master elapsed clock.
 * Outer node handles enter/exit smoothly; inner node handles subtle floatY so the
 * two transforms never compete or jitter/shake on frame entry.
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

  const floatY = useTransform(elapsedMV, ms => Math.sin(ms * 0.002 + phase) * 2.5)

  return (
    <motion.div
      className={`vhm-struggle-card-wrap is-pos-${index}`}
      initial={{ opacity: 0, x: entry.x, y: entry.y, scale: entry.scale }}
      animate={
        converging
          ? { opacity: 0, x: converge.x, y: converge.y, scale: converge.scale }
          : { opacity: 1, x: 0, y: 0, scale: 1 }
      }
      exit={{ opacity: 0, scale: 0.9 }}
      transition={
        converging
          ? { duration: 0.24, ease: SMOOTH_EASE }
          : { duration: 0.32, delay: index * 0.05, ease: SMOOTH_EASE }
      }
      aria-hidden="true"
    >
      <motion.div className="vhm-struggle-card" style={{ y: floatY }}>
        <span className="vhm-struggle-icon">
          <MessageCircle size={14} strokeWidth={2} />
        </span>
        <span className="vhm-struggle-copy">{text}</span>
      </motion.div>
    </motion.div>
  )
}
