import { motion } from 'motion/react'
import { ArrowUp, Search } from 'lucide-react'
import { SMOOTH_EASE, SOFT_SPRING } from '../motion.config'

interface AnimatedSearchInputProps {
  text: string
  showCaret: boolean
  isReady: boolean
  isClicked: boolean
  compact?: boolean
}

/**
 * Decorative conversational search pill (no real input or network request).
 * Shares `layoutId="hero-search-pill"` so it glides smoothly from Scene 01 → Scene 02.
 */
export function AnimatedSearchInput({
  text,
  showCaret,
  isReady,
  isClicked,
  compact = false,
}: AnimatedSearchInputProps) {
  return (
    <motion.div
      layoutId="hero-search-pill"
      className={`vhm-search-pill ${compact ? 'is-compact' : ''}`}
      initial={{ opacity: 0, scale: 0.94, y: 12 }}
      animate={{
        opacity: compact ? 0.72 : 1,
        scale: compact ? 0.88 : 1,
        y: 0,
      }}
      exit={{ opacity: 0, scale: 0.92, y: -14 }}
      transition={{ duration: 0.42, ease: SMOOTH_EASE }}
      aria-hidden="true"
    >
      <span className="vhm-search-icon">
        <Search size={compact ? 15 : 18} strokeWidth={2} />
      </span>

      <span className="vhm-search-text">
        <span>{text}</span>
        {showCaret && <span className="vhm-search-caret" />}
      </span>

      <motion.span
        className={`vhm-search-submit ${isReady ? 'is-ready' : ''}`}
        animate={isClicked ? { scale: [1, 0.84, 1.04, 1] } : { scale: 1 }}
        transition={SOFT_SPRING}
      >
        {isClicked && (
          <motion.span
            className="vhm-search-ripple"
            initial={{ opacity: 0.75, scale: 0.85 }}
            animate={{ opacity: 0, scale: 1.95 }}
            transition={{ duration: 0.48, ease: SMOOTH_EASE }}
          />
        )}
        <ArrowUp size={compact ? 14 : 16} strokeWidth={2.4} />
      </motion.span>
    </motion.div>
  )
}
