import { type ReactNode, useCallback, useEffect, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { AnimatePresence, motion, MotionConfig, useReducedMotion } from 'motion/react'
import { ArrowRight, ChevronRight, Menu, SkipForward, X } from 'lucide-react'
import { HeroContent } from './HeroContent'
import { HeroMotionStage } from './HeroMotionStage'
import { HeroOfferBrief, type OfferCourseSummary } from '../OffersSection'
import type { OffersConfig } from '../../types/database'
import './hero.css'

const GLIDE_EASE = [0.16, 1, 0.3, 1] as const

// Resets on full browser reload; stays true across SPA navigation within the same page load.
let hasVisitedHomeIntroOnLoad = false

const INTRO_NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Comm Gym', href: '/#communication-gym' },
  { label: 'Courses', to: '/courses' },
  { label: 'Trainer', to: '/trainer' },
  { label: 'Contest', to: '/contest', live: true },
  { label: 'Success Stories', to: '/stories' },
  { label: 'About Us', to: '/about' },
  { label: 'Contact', to: '/contact' },
] as const

export interface HeroSectionProps {
  onBookDemo: () => void
  onHowItWorks?: () => void
  exploreHref?: string
  trustBar?: ReactNode
  /** Optional real SiteHeader to keep hidden during intro and animate in after all frames complete */
  header?: ReactNode
  courses?: OfferCourseSummary[]
  offersConfig?: OffersConfig
  onOpenOffers?: () => void
}

function IntroCornerControls({
  onSkip,
  onBookDemo,
}: {
  onSkip: () => void
  onBookDemo: () => void
}) {
  const [menuOpen, setMenuOpen] = useState(false)

  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <div
      className="vhm-intro-corner"
      onClick={e => e.stopPropagation()}
    >
      <button
        type="button"
        className="vhm-intro-skip-btn"
        onClick={onSkip}
        aria-label="Skip intro animation"
        title="Skip intro"
      >
        <SkipForward size={16} strokeWidth={2} />
      </button>

      <button
        type="button"
        className={`vhm-intro-hamburger ${menuOpen ? 'is-open' : ''}`}
        aria-label={menuOpen ? 'Close menu' : 'Open navigation menu'}
        aria-expanded={menuOpen}
        onClick={() => setMenuOpen(open => !open)}
      >
        {menuOpen ? <X size={18} strokeWidth={2} /> : <Menu size={18} strokeWidth={2} />}
      </button>

      <AnimatePresence>
        {menuOpen && (
          <>
            <motion.div
              className="vhm-intro-menu-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMenuOpen(false)}
              aria-hidden="true"
            />
            <motion.nav
              className="vhm-intro-menu-drawer"
              aria-label="Navigation menu"
              initial={{ opacity: 0, y: -10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.24, ease: GLIDE_EASE }}
            >
              {INTRO_NAV_LINKS.map(item =>
                'href' in item ? (
                  <a
                    key={item.label}
                    href={item.href}
                    className="vhm-intro-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span>{item.label}</span>
                    <ChevronRight size={15} />
                  </a>
                ) : (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="vhm-intro-menu-link"
                    onClick={() => setMenuOpen(false)}
                  >
                    <span className="vhm-intro-menu-label">
                      <span>{item.label}</span>
                      {'live' in item && item.live && (
                        <span className="vhm-intro-live-badge">LIVE</span>
                      )}
                    </span>
                    <ChevronRight size={15} />
                  </Link>
                )
              )}

              <button
                type="button"
                className="vhm-btn-primary vhm-intro-menu-cta"
                onClick={() => {
                  setMenuOpen(false)
                  onBookDemo()
                }}
              >
                <span>Book a Free Demo</span>
                <ArrowRight size={15} strokeWidth={2.2} />
              </button>
            </motion.nav>
          </>
        )}
      </AnimatePresence>
    </div>
  )
}

function HeroSectionInner({
  onBookDemo,
  onHowItWorks,
  exploreHref = '/#courses',
  trustBar,
  header,
  courses = [],
  offersConfig,
  onOpenOffers,
}: HeroSectionProps) {
  const reducedMotion = Boolean(useReducedMotion())
  const skipIntroInitially = reducedMotion || hasVisitedHomeIntroOnLoad
  const [introComplete, setIntroComplete] = useState(skipIntroInitially)
  const [cameFromIntro, setCameFromIntro] = useState(false)
  const [mountStage, setMountStage] = useState(skipIntroInitially)
  const [navRevealing, setNavRevealing] = useState(false)

  useEffect(() => {
    const mountedAt = Date.now()
    return () => {
      const path = typeof window !== 'undefined' ? window.location.pathname : '/'
      const isHomePath = path === '/' || path === '/home'
      // Avoid flipping on React StrictMode's synchronous initial double-mount on Home
      if (!isHomePath || Date.now() - mountedAt > 120) {
        hasVisitedHomeIntroOnLoad = true
      }
    }
  }, [])

  useEffect(() => {
    if (reducedMotion) {
      setIntroComplete(true)
      setMountStage(true)
      setNavRevealing(false)
    }
  }, [reducedMotion])

  // Hide floating WhatsApp FAB during the clean full-page intro; restore smoothly once settled or unmounted
  useEffect(() => {
    if (introComplete) {
      document.body.classList.remove('vhm-intro-active')
      return
    }
    document.body.classList.add('vhm-intro-active')
    return () => {
      document.body.classList.remove('vhm-intro-active')
    }
  }, [introComplete])

  // Clear stagger reveal class once all navbar items have settled
  useEffect(() => {
    if (!navRevealing) return
    const timer = window.setTimeout(() => setNavRevealing(false), 1150)
    return () => window.clearTimeout(timer)
  }, [navRevealing])

  // Mount the right-side looping stage slightly after the text glide begins
  // so frame 1 of the sentence-by-sentence GPU glide stays 100% unobstructed.
  useEffect(() => {
    if (!introComplete || mountStage) return
    const timer = window.setTimeout(() => setMountStage(true), 240)
    return () => window.clearTimeout(timer)
  }, [introComplete, mountStage])

  const finishIntro = useCallback(() => {
    hasVisitedHomeIntroOnLoad = true
    setCameFromIntro(true)
    setIntroComplete(true)
    if (!reducedMotion) {
      setNavRevealing(true)
    }
  }, [reducedMotion])

  return (
    <>
      {/* Real full navbar: hidden during intro (zero strip!), items stagger in left → right once complete */}
      {header && introComplete && (
        <div
          className={`vhm-header-reveal ${navRevealing ? 'is-stagger-revealing' : ''}`}
        >
          <div className="vhm-header-content">
            {header}
          </div>
        </div>
      )}

      <section
        id="home"
        className={`vhm-hero ${introComplete ? 'is-settled' : 'is-intro-phase'}`}
        aria-label="VERBORA Hero"
      >
        {!introComplete ? (
          <div className="vhm-intro-shell">
            <IntroCornerControls onSkip={finishIntro} onBookDemo={onBookDemo} />
            <HeroMotionStage
              variant="intro"
              onIntroComplete={finishIntro}
              onBookDemo={onBookDemo}
              exploreHref={exploreHref}
            />
          </div>
        ) : (
          <div className="vhm-settled-shell">
            {onOpenOffers && (
              <HeroOfferBrief
                courses={courses}
                offersConfig={offersConfig}
                onOpenOffers={onOpenOffers}
              />
            )}

            <div className="vhm-container">
              <HeroContent
                onBookDemo={onBookDemo}
                onHowItWorks={onHowItWorks}
                exploreHref={exploreHref}
                glideFromCenter={cameFromIntro && !reducedMotion}
              />

              <div className="vhm-docked-stage-slot">
                {mountStage && (
                  <motion.div
                    className="vhm-docked-stage-wrap"
                    initial={cameFromIntro && !reducedMotion ? { opacity: 0, x: 32, scale: 0.97 } : false}
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    transition={{ duration: 0.72, ease: GLIDE_EASE }}
                  >
                    <HeroMotionStage variant="stage" />
                  </motion.div>
                )}
              </div>
            </div>

            {trustBar && (
              <motion.div
                className="vhm-trust-container"
                initial={cameFromIntro && !reducedMotion ? { opacity: 0, y: 14 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55, delay: 0.42, ease: GLIDE_EASE }}
              >
                {trustBar}
              </motion.div>
            )}
          </div>
        )}
      </section>
    </>
  )
}

/**
 * VERBORA Premium Cinematic Hero Section.
 * Phase 1 (initial render): true full-screen living story with only top-right Skip + Hamburger.
 * Phase 2 (after finale frame or Skip): real SiteHeader slides down, Hero copy glides
 * sentence-by-sentence to the left, and the 4:3 looping Motion stage enters on the right.
 */
export function HeroSection(props: HeroSectionProps) {
  return (
    <MotionConfig reducedMotion="user">
      <HeroSectionInner {...props} />
    </MotionConfig>
  )
}
