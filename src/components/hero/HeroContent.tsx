import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { motion } from 'motion/react'
import { ArrowRight, Play, Trophy } from 'lucide-react'
import { HERO_STATIC_COPY, STAGE_COPY } from './motion/motion.config'

const GLIDE_EASE = [0.16, 1, 0.3, 1] as const

interface HeroContentProps {
  onBookDemo: () => void
  onHowItWorks?: () => void
  exploreHref?: string
  /** Centered display when rendered as the final full-page intro frame */
  centered?: boolean
  /** When true (Phase 2 immediately after the centered intro), each line glides smoothly from center → left via pure GPU transform */
  glideFromCenter?: boolean
}

function useCenterShiftX(active: boolean) {
  const ref = useRef<HTMLDivElement | null>(null)
  const [deltas, setDeltas] = useState<[number, number, number, number] | null>(null)

  useLayoutEffect(() => {
    if (!active || !ref.current || typeof window === 'undefined') return
    const items = Array.from(
      ref.current.querySelectorAll<HTMLElement>('[data-glide-item]')
    )
    if (items.length !== 4) return

    const vwCenter = window.innerWidth / 2
    const next = items.map(el => {
      const rect = el.getBoundingClientRect()
      const elCenter = rect.left + rect.width / 2
      return Math.round(vwCenter - elCenter)
    }) as [number, number, number, number]

    setDeltas(next)
  }, [active])

  return { ref, deltas }
}

/**
 * Hero editorial content block.
 * Uses pure GPU-composited translate3d transforms (zero FLIP layout reflow) so the
 * sentence-by-sentence shift from center → left column runs silky-smooth at 60–120fps.
 */
export function HeroContent({
  onHowItWorks,
  exploreHref = '/#courses',
  centered = false,
  glideFromCenter = false,
}: HeroContentProps) {
  const { ref, deltas } = useCenterShiftX(glideFromCenter && !centered)

  const getProps = (idx: number, introDelay: number, glideDelay: number) => {
    if (centered) {
      return {
        initial: { opacity: 0, y: 14 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.3, delay: introDelay, ease: GLIDE_EASE },
      }
    }
    if (glideFromCenter && deltas) {
      return {
        initial: { x: deltas[idx], opacity: 1 },
        animate: { x: 0, opacity: 1 },
        transition: { duration: 0.85, delay: glideDelay, ease: GLIDE_EASE },
      }
    }
    if (glideFromCenter && !deltas) {
      // Hold off initial jump until the single synchronous useLayoutEffect measurement finishes
      return {
        initial: false as const,
        animate: { x: 0, opacity: 1 },
      }
    }
    return {
      initial: false as const,
      animate: { x: 0, opacity: 1 },
    }
  }

  // Only pass the animated `x` key once deltas are measured so Motion runs a clean single GPU transition
  const animKey = glideFromCenter && !centered ? (deltas ? 'gliding' : 'measuring') : 'static'

  return (
    <div
      ref={ref}
      className={`vhm-content ${centered ? 'is-centered' : ''} ${glideFromCenter && !centered ? 'is-gliding' : ''}`}
    >
      <motion.p
        key={`eyebrow-${animKey}`}
        data-glide-item="0"
        className="vhm-eyebrow"
        {...getProps(0, 0.02, 0)}
      >
        {HERO_STATIC_COPY.eyebrow}
      </motion.p>

      <motion.h1
        key={`headline-${animKey}`}
        data-glide-item="1"
        className="vhm-headline"
        {...getProps(1, 0.07, 0.08)}
      >
        {HERO_STATIC_COPY.headline}
      </motion.h1>

      <motion.p
        key={`desc-${animKey}`}
        data-glide-item="2"
        className="vhm-description"
        {...getProps(2, 0.12, 0.16)}
      >
        <span className="vhm-desc-desktop">{HERO_STATIC_COPY.description}</span>
        <span className="vhm-desc-mobile">{HERO_STATIC_COPY.mobileDescription}</span>
      </motion.p>

      <motion.div
        key={`cta-${animKey}`}
        data-glide-item="3"
        className="vhm-cta-row"
        {...getProps(3, 0.17, 0.24)}
      >
        <Link to="/contest" className="vhm-btn-primary">
          <Trophy size={15} strokeWidth={2} />
          <span>{HERO_STATIC_COPY.primaryCta}</span>
          <ArrowRight size={16} strokeWidth={2.2} />
        </Link>

        <a href={exploreHref} className="vhm-btn-secondary">
          <span>{HERO_STATIC_COPY.secondaryCta}</span>
        </a>
      </motion.div>

      {!centered && (
        <motion.div
          className="vhm-meta-row"
          initial={glideFromCenter ? { opacity: 0, y: 8 } : false}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.48, delay: glideFromCenter ? 0.46 : 0, ease: GLIDE_EASE }}
        >
          <a href="/#communication-gym" className="vhm-docked-price-caption">
            <span className="vhm-caption-name">{STAGE_COPY.programsHeading}</span>
            <span className="vhm-caption-sep" aria-hidden="true">·</span>
            <strong className="vhm-caption-price">
              {STAGE_COPY.gymPrice}
              <span> {STAGE_COPY.gymPriceUnit}</span>
            </strong>
            <ArrowRight size={13} strokeWidth={2.2} className="vhm-caption-arrow" aria-hidden="true" />
          </a>

          {onHowItWorks && (
            <button
              type="button"
              className="vhm-video-icon-btn"
              onClick={onHowItWorks}
              aria-label="How It Works — Watch video"
              title="How It Works"
            >
              <Play size={13} fill="currentColor" strokeWidth={1.8} />
            </button>
          )}
        </motion.div>
      )}
    </div>
  )
}
