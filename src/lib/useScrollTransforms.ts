import { useEffect } from 'react'

const TRANSFORM_SELECTORS = [
  '.comm-gym-card',
  '.comm-gym-photo',
  '.home-trainer-photo-card',
  '.why-compare-card.why-belief-card',
  '.why-editorial-lead',
  '.footer-cta-card',
  '.home-trainer-showcase',
  '.course-card:not(.course-card-skeleton)',
]

/**
 * Drives smooth continuous scroll-linked CSS transforms (--hero-exit, --st-p)
 * on Home page elements via requestAnimationFrame without React re-renders.
 */
export function useScrollTransforms(enabled: boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined' || !enabled) return

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) return

    let rafId = 0

    const update = () => {
      rafId = 0
      const vh = window.innerHeight || 800
      const scrollY = window.scrollY || window.pageYOffset || 0

      // Hero scroll exit progress [0 .. 1]
      const hero = document.getElementById('home')
      if (hero) {
        const heroHeight = Math.max(360, hero.offsetHeight || vh)
        const exitProgress = Math.max(0, Math.min(1, scrollY / (heroHeight * 0.85)))
        hero.style.setProperty('--hero-exit', exitProgress.toFixed(4))
      }

      // Viewport-centered progress [-1 .. 1] for home showcase elements
      const selector = TRANSFORM_SELECTORS.join(', ')
      document.querySelectorAll<HTMLElement>(selector).forEach(el => {
        const sr = el.getAttribute('data-sr')
        if (sr === 'pending' || sr === 'visible') return

        const rect = el.getBoundingClientRect()
        if (rect.bottom < -120 || rect.top > vh + 120) return

        const centerOffset = rect.top + rect.height * 0.5 - vh * 0.5
        const normalized = Math.max(-1, Math.min(1, centerOffset / (vh * 0.75)))
        el.style.setProperty('--st-p', normalized.toFixed(4))
        el.classList.add('scroll-motion-ready')
      })
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update)
      }
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [enabled])
}
