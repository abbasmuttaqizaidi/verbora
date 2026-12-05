import { useEffect } from 'react'

const REVEAL_SELECTOR = [
  // Shared & landing headers
  '.home-row-header',
  '.about-section-header',
  '.stories-section-header',
  // Courses
  '.course-card:not(.course-card-skeleton)',
  // Placements
  '.placement-marquee-viewport',
  // Communication Gym
  '.comm-gym-card',
  '.comm-gym-highlight-card',
  '.comm-gym-activity-item',
  '.comm-gym-photo-wrap',
  '.comm-gym-how-card',
  '.comm-gym-membership-card',
  '.comm-gym-mobile-details-btn',
  '.comm-gym-mobile-bottom',
  // Why VERBORA
  '.why-editorial-grid',
  '.why-editorial-lead',
  '.why-compare-card',
  '.why-belief-row',
  '.why-mobile-pillars',
  '.why-mobile-details-btn',
  // Home Trainer Section
  '.home-trainer-showcase',
  '.home-trainer-photo-card',
  '.home-trainer-info-col',
  '.home-trainer-stats-row',
  '.home-trainer-stat-box',
  '.home-trainer-story-block',
  '.trainer-mobile-identity',
  '.trainer-mobile-details-btn',
  '.trainer-mobile-actions',
  // Testimonials horizontal track & cards
  '.home-cards-scroll-track',
  '.home-testimonial-item-card',
  // Footer
  '.footer-cta-card',
  '.footer-col',
  // About Page
  '.about-stat-card',
  '.about-story-card',
  '.about-value-card',
  '.about-method-card',
  '.about-cohort-card',
  '.about-cta-card',
  // Trainer Page
  '.trainer-stat-card',
  '.trainer-story-card',
  '.trainer-pillar-card',
  '.trainer-specialty-card',
  '.trainer-step-card',
  '.trainer-review-card',
  '.trainer-credentials-card',
  '.trainer-cta-card',
  // Stories Page
  '.stories-stat-card',
  '.stories-spotlight-card',
  '.story-journey-card',
  '.stories-impact-card',
  '.impact-box',
  '.stories-cta-card',
  // Contact Page
  '.contact-channel-card',
  '.contact-form-card',
  '.contact-faq-item',
  '.contact-trainer-card',
  // Course Detail Page
  '.course-detail-video-section',
  '.course-detail-body > *',
  '.topic-card',
  '.detail-other .section-title-wrap',
  // Contest Page
  '.contest-block-card',
  '.contest-prize-card',
  '.contest-register-card',
  '.contest-closed-card',
].join(', ')

const TRANSITION_DURATION_MS = 900
const STAGGER_STEP_MS = 90
const MAX_STAGGER_MS = 480

/**
 * Attaches an IntersectionObserver + MutationObserver to reveal cards and
 * sections with a smooth upward entrance as the user scrolls down.
 */
export function useScrollReveal(pathname: string, enabled: boolean): void {
  useEffect(() => {
    if (typeof window === 'undefined') return

    const root = document.getElementById('root') || document.body
    if (!root) return

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (!enabled || reducedMotion || !('IntersectionObserver' in window)) {
      root.querySelectorAll<HTMLElement>('[data-sr]').forEach(el => {
        el.removeAttribute('data-sr')
        el.style.removeProperty('--sr-delay')
      })
      return
    }

    let disposed = false
    const timers = new Set<number>()
    let observer: IntersectionObserver | null = null
    let mutationObserver: MutationObserver | null = null
    let rafScrollId = 0
    let rafInitId = 0

    const scheduleTimer = (fn: () => void, ms: number) => {
      const id = window.setTimeout(() => {
        timers.delete(id)
        if (!disposed) fn()
      }, ms)
      timers.add(id)
    }

    const revealElement = (el: HTMLElement, delayMs: number) => {
      if (disposed) return
      const state = el.getAttribute('data-sr')
      if (state !== 'pending') return

      observer?.unobserve(el)

      if (delayMs > 0) {
        el.style.setProperty('--sr-delay', `${delayMs}ms`)
      } else {
        el.style.removeProperty('--sr-delay')
      }
      el.setAttribute('data-sr', 'visible')

      scheduleTimer(() => {
        el.setAttribute('data-sr', 'done')
        el.style.removeProperty('--sr-delay')
      }, delayMs + TRANSITION_DURATION_MS)

      if (el.classList.contains('home-cards-scroll-track')) {
        const cards = el.querySelectorAll<HTMLElement>('.home-testimonial-item-card[data-sr="pending"]')
        cards.forEach((card, idx) => {
          revealElement(card, Math.min(idx * STAGGER_STEP_MS, MAX_STAGGER_MS))
        })
      }

      if (el.classList.contains('home-trainer-stats-row')) {
        const boxes = el.querySelectorAll<HTMLElement>('.home-trainer-stat-box[data-sr="pending"]')
        boxes.forEach((box, idx) => {
          revealElement(box, Math.min(idx * STAGGER_STEP_MS, MAX_STAGGER_MS))
        })
      }
    }

    const revealBatch = (elements: HTMLElement[]) => {
      if (elements.length === 0) return
      const sorted = [...elements].sort((a, b) => {
        if (a === b) return 0
        const pos = a.compareDocumentPosition(b)
        return pos & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
      })

      sorted.forEach((el, idx) => {
        const delayMs = Math.min(idx * STAGGER_STEP_MS, MAX_STAGGER_MS)
        revealElement(el, delayMs)
      })
    }

    const getHorizontalParentTrack = (el: HTMLElement): HTMLElement | null => {
      if (el.classList.contains('home-testimonial-item-card')) {
        return el.closest<HTMLElement>('.home-cards-scroll-track')
      }
      if (el.classList.contains('home-trainer-stat-box')) {
        return el.closest<HTMLElement>('.home-trainer-stats-row')
      }
      return null
    }

    observer = new IntersectionObserver(
      entries => {
        const entering: HTMLElement[] = []
        for (const entry of entries) {
          if (entry.isIntersecting && entry.target instanceof HTMLElement) {
            entering.push(entry.target)
          }
        }
        revealBatch(entering)
      },
      {
        threshold: 0.01,
        rootMargin: '0px 0px -28px 0px',
      },
    )

    const collectTargets = (container: ParentNode): HTMLElement[] => {
      const result: HTMLElement[] = []
      if (container instanceof HTMLElement && container.matches(REVEAL_SELECTOR)) {
        result.push(container)
      }
      container.querySelectorAll<HTMLElement>(REVEAL_SELECTOR).forEach(el => {
        result.push(el)
      })
      return result
    }

    const registerContainer = (container: ParentNode) => {
      if (disposed) return
      const targets = collectTargets(container)
      const immediateReveal: HTMLElement[] = []

      for (const el of targets) {
        if (el.hasAttribute('data-sr')) continue

        const horizontalParent = getHorizontalParentTrack(el)
        if (horizontalParent) {
          const trackState = horizontalParent.getAttribute('data-sr')
          el.setAttribute('data-sr', 'pending')
          if (trackState === 'visible' || trackState === 'done') {
            immediateReveal.push(el)
          }
          continue
        }

        const rect = el.getBoundingClientRect()
        if (rect.bottom <= 0) {
          el.setAttribute('data-sr', 'done')
        } else if (rect.top < window.innerHeight - 28) {
          el.setAttribute('data-sr', 'pending')
          immediateReveal.push(el)
        } else {
          el.setAttribute('data-sr', 'pending')
          observer?.observe(el)
        }
      }

      if (immediateReveal.length > 0) {
        // Two animation frames guarantee [data-sr="pending"] is painted before transitioning to visible
        window.requestAnimationFrame(() => {
          if (disposed) return
          window.requestAnimationFrame(() => {
            if (!disposed) revealBatch(immediateReveal)
          })
        })
      }
    }

    const checkPendingInView = () => {
      if (disposed) return
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24
      const pending = root.querySelectorAll<HTMLElement>('[data-sr="pending"]')
      const toReveal: HTMLElement[] = []

      pending.forEach(el => {
        const horizontalParent = getHorizontalParentTrack(el)
        if (horizontalParent) {
          const trackState = horizontalParent.getAttribute('data-sr')
          if (atBottom || trackState === 'visible' || trackState === 'done') {
            toReveal.push(el)
          }
          return
        }

        if (atBottom) {
          toReveal.push(el)
          return
        }

        const rect = el.getBoundingClientRect()
        if (rect.top < window.innerHeight - 24) {
          toReveal.push(el)
        }
      })

      if (toReveal.length > 0) {
        revealBatch(toReveal)
      }
    }

    const onScrollOrResize = () => {
      if (rafScrollId) return
      rafScrollId = window.requestAnimationFrame(() => {
        rafScrollId = 0
        checkPendingInView()
      })
    }

    // Run initial registration on next frame so route scroll-to-top has settled.
    rafInitId = window.requestAnimationFrame(() => {
      rafInitId = 0
      if (disposed) return
      registerContainer(root)

      mutationObserver = new MutationObserver(mutations => {
        for (const mutation of mutations) {
          mutation.addedNodes.forEach(node => {
            if (node instanceof HTMLElement) {
              registerContainer(node)
            }
          })
        }
      })
      mutationObserver.observe(root, { childList: true, subtree: true })
    })

    window.addEventListener('scroll', onScrollOrResize, { passive: true })
    window.addEventListener('resize', onScrollOrResize, { passive: true })

    return () => {
      disposed = true
      if (rafInitId) window.cancelAnimationFrame(rafInitId)
      if (rafScrollId) window.cancelAnimationFrame(rafScrollId)
      window.removeEventListener('scroll', onScrollOrResize)
      window.removeEventListener('resize', onScrollOrResize)
      observer?.disconnect()
      mutationObserver?.disconnect()
      timers.forEach(id => window.clearTimeout(id))
      timers.clear()
    }
  }, [pathname, enabled])
}
