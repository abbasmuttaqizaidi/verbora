import { motion } from 'motion/react'
import { SMOOTH_EASE } from '../motion.config'

interface AnimatedTypographyProps {
  text: string
  accentWord?: string
  startDelay?: number
  wordStagger?: number
  className?: string
  show?: boolean
}

/**
 * Masked word-by-word kinetic typography reveal.
 * Uses only transform & opacity inside overflow-hidden word masks for crisp 60fps motion.
 */
export function AnimatedTypography({
  text,
  accentWord,
  startDelay = 0,
  wordStagger = 0.065,
  className,
  show = true,
}: AnimatedTypographyProps) {
  const words = text.split(' ')

  return (
    <p className={`vhm-kinetic-line ${className ?? ''}`} aria-hidden="true">
      {words.map((word, idx) => {
        const isAccent = accentWord && word.toLowerCase().includes(accentWord.toLowerCase().replace('.', ''))
        return (
          <span key={`${word}-${idx}`} className="vhm-word-mask">
            <motion.span
              className={`vhm-word-inner ${isAccent ? 'is-accent' : ''}`}
              initial={{ opacity: 0, y: '105%' }}
              animate={
                show
                  ? { opacity: 1, y: '0%' }
                  : { opacity: 0, y: '-70%' }
              }
              transition={{
                duration: 0.46,
                delay: show ? startDelay + idx * wordStagger : 0,
                ease: SMOOTH_EASE,
              }}
            >
              {word}
              {isAccent && (
                <svg
                  className="vhm-accent-underline"
                  viewBox="0 0 120 10"
                  fill="none"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <motion.path
                    d="M2 7.5C32 2.5 88 2 118 6.5"
                    stroke="#04a8eb"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={show ? { pathLength: 1, opacity: 0.9 } : { pathLength: 0, opacity: 0 }}
                    transition={{
                      pathLength: { duration: 0.52, delay: startDelay + idx * wordStagger + 0.24, ease: SMOOTH_EASE },
                      opacity: { duration: 0.18, delay: startDelay + idx * wordStagger + 0.22 },
                    }}
                  />
                </svg>
              )}
              {idx < words.length - 1 ? '\u00A0' : ''}
            </motion.span>
          </span>
        )
      })}
    </p>
  )
}
