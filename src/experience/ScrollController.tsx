import { useEffect } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import type { ExperienceChapterId } from './designTokens'

gsap.registerPlugin(ScrollTrigger)

interface ScrollControllerProps {
  containerRef: React.RefObject<HTMLDivElement | null>
  scrollProgressRef: React.MutableRefObject<number>
  progressIndicatorRef?: React.RefObject<HTMLDivElement | null>
  clarityBarRef?: React.RefObject<HTMLDivElement | null>
  onActiveChapterChange: (chapter: ExperienceChapterId) => void
  reducedMotion: boolean
}

/**
 * Connects native document scroll position to the persistent 3D sculpture
 * and chapter-level editorial reveals via GSAP ScrollTrigger.
 * Never locks or hijacks scrolling; reverses seamlessly on upward scroll.
 */
export function ScrollController({
  containerRef,
  scrollProgressRef,
  progressIndicatorRef,
  clarityBarRef,
  onActiveChapterChange,
  reducedMotion,
}: ScrollControllerProps) {
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const ctx = gsap.context(() => {
      // Master timeline scrubber across the entire /experience document height.
      ScrollTrigger.create({
        trigger: container,
        start: 'top top',
        end: 'bottom bottom',
        scrub: reducedMotion ? false : 0.6,
        invalidateOnRefresh: true,
        onUpdate: (self) => {
          const p = self.progress
          scrollProgressRef.current = p

          if (progressIndicatorRef?.current) {
            progressIndicatorRef.current.style.transform = `scaleX(${p.toFixed(4)})`
          }

          // Sync the About Us Hesitation -> Clarity indicator with sculpture progress [0.36..0.60]
          if (clarityBarRef?.current) {
            const clarityRatio = Math.max(0, Math.min(1, (p - 0.36) / 0.24))
            clarityBarRef.current.style.transform = `scaleX(${clarityRatio.toFixed(4)})`
          }
        },
      })

      // Active chapter tracking for minimal chapter navigation.
      const chapterSections = gsap.utils.toArray<HTMLElement>('[data-exp-chapter]', container)
      chapterSections.forEach((section) => {
        const id = section.dataset.expChapter as ExperienceChapterId | undefined
        if (!id) return

        ScrollTrigger.create({
          trigger: section,
          start: 'top 46%',
          end: 'bottom 46%',
          onEnter: () => onActiveChapterChange(id),
          onEnterBack: () => onActiveChapterChange(id),
        })
      })

      const revealNodes = gsap.utils.toArray<HTMLElement>('[data-exp-reveal]', container)
      const maskNodes = gsap.utils.toArray<HTMLElement>('[data-exp-mask]', container)
      const ruleNodes = gsap.utils.toArray<HTMLElement>('[data-exp-rule]', container)
      const staggerGroups = gsap.utils.toArray<HTMLElement>('[data-exp-stagger-group]', container)
      const parallaxNodes = gsap.utils.toArray<HTMLElement>('[data-exp-parallax]', container)

      if (reducedMotion) {
        gsap.set([...revealNodes, ...maskNodes, ...ruleNodes, ...parallaxNodes], {
          clearProps: 'all',
          opacity: 1,
          y: 0,
          scaleX: 1,
          clipPath: 'none',
        })
        if (clarityBarRef?.current) {
          clarityBarRef.current.style.transform = 'scaleX(1)'
        }
        return
      }

      // 1. Masked editorial headline reveals per chapter
      chapterSections.forEach((section) => {
        const localMasks = section.querySelectorAll<HTMLElement>('[data-exp-mask]')
        if (localMasks.length > 0) {
          gsap.fromTo(
            localMasks,
            {
              yPercent: 24,
              opacity: 0,
              clipPath: 'inset(0% 0% 100% 0%)',
            },
            {
              yPercent: 0,
              opacity: 1,
              clipPath: 'inset(0% 0% 0% 0%)',
              duration: 0.85,
              stagger: 0.09,
              ease: 'power3.out',
              scrollTrigger: {
                trigger: section,
                start: 'top 76%',
                toggleActions: 'play none none reverse',
              },
            },
          )
        }
      })

      // 2. Architectural hairline rules drawing horizontally on scroll entry
      ruleNodes.forEach((rule) => {
        gsap.fromTo(
          rule,
          { scaleX: 0, transformOrigin: 'left center' },
          {
            scaleX: 1,
            duration: 0.9,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: rule,
              start: 'top 86%',
              toggleActions: 'play none none reverse',
            },
          },
        )
      })

      // 3. Staggered list items (pillars, framework steps, credentials)
      staggerGroups.forEach((group) => {
        const items = group.querySelectorAll<HTMLElement>('[data-exp-stagger-item]')
        if (items.length === 0) return
        gsap.fromTo(
          items,
          { opacity: 0, x: 18, y: 12 },
          {
            opacity: 1,
            x: 0,
            y: 0,
            duration: 0.72,
            stagger: 0.09,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: group,
              start: 'top 82%',
              toggleActions: 'play none none reverse',
            },
          },
        )
      })

      // 4. Individual editorial block reveals with subtle depth displacement
      revealNodes.forEach((el) => {
        const delayAttr = Number(el.dataset.expDelay ?? '0')
        const shiftY = Number(el.dataset.expShift ?? '24')

        gsap.fromTo(
          el,
          {
            opacity: 0,
            y: shiftY,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.76,
            delay: Number.isFinite(delayAttr) ? delayAttr : 0,
            ease: 'power3.out',
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              toggleActions: 'play none none reverse',
            },
          },
        )
      })

      // 5. Continuous subtle foreground/background parallax displacement
      parallaxNodes.forEach((el) => {
        const distance = Number(el.dataset.expParallax ?? '-22')
        gsap.fromTo(
          el,
          { y: -distance * 0.45 },
          {
            y: distance,
            ease: 'none',
            scrollTrigger: {
              trigger: el,
              start: 'top bottom',
              end: 'bottom top',
              scrub: 0.8,
            },
          },
        )
      })
    }, container)

    const refreshTrigger = () => ScrollTrigger.refresh()
    const refreshId = window.setTimeout(refreshTrigger, 200)
    window.addEventListener('resize', refreshTrigger, { passive: true })

    return () => {
      window.clearTimeout(refreshId)
      window.removeEventListener('resize', refreshTrigger)
      ctx.revert()
    }
  }, [
    containerRef,
    scrollProgressRef,
    progressIndicatorRef,
    clarityBarRef,
    onActiveChapterChange,
    reducedMotion,
  ])

  return null
}
