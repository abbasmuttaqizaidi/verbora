import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link } from '@tanstack/react-router'
import { CalendarDays, Trophy } from 'lucide-react'

interface RouteStop {
  id: string
  label: string
}

const HOME_ROUTE_STOPS: RouteStop[] = [
  { id: 'home', label: 'Home' },
  { id: 'courses', label: 'Courses' },
  { id: 'placements', label: 'Placements' },
  { id: 'communication-gym', label: 'Comm Gym' },
  { id: 'about', label: 'Why Us' },
  { id: 'trainer-profile', label: 'Trainer' },
  { id: 'stories', label: 'Stories' },
  { id: 'contact', label: 'Contact' },
]

interface ScrollRouteBarProps {
  onDemo: () => void
  showContestCta: boolean
}

/**
 * Floating morphing route dock that appears as the user scrolls past the Hero:
 * - Tracks the active section live with a sliding glowing pill indicator
 * - Scrolls routes smoothly along the track to keep the active stop centered
 * - Displays a continuous page scroll progress bar along the capsule edge
 */
export function ScrollRouteBar({ onDemo, showContestCta }: ScrollRouteBarProps) {
  const [isVisible, setIsVisible] = useState(false)
  const [activeId, setActiveId] = useState<string>('home')
  const [scrollProgress, setScrollProgress] = useState(0)
  const [pillStyle, setPillStyle] = useState<{ x: number; width: number; ready: boolean }>({
    x: 0,
    width: 0,
    ready: false,
  })

  const trackRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({})

  const stops = useMemo(() => HOME_ROUTE_STOPS, [])

  // Track scroll visibility, active section, and overall page progress via rAF
  useEffect(() => {
    if (typeof window === 'undefined') return

    let rafId = 0

    const updateFromScroll = () => {
      rafId = 0
      const scrollY = window.scrollY || window.pageYOffset || 0
      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      )
      const progress = Math.max(0, Math.min(1, scrollY / maxScroll))
      setScrollProgress(progress)
      setIsVisible(scrollY > 170)

      // Pick the section whose top has crossed the upper 35% of viewport
      const triggerY = window.innerHeight * 0.36
      let current = stops[0].id
      for (const stop of stops) {
        const el = document.getElementById(stop.id)
        if (!el) continue
        const rect = el.getBoundingClientRect()
        if (rect.top <= triggerY) {
          current = stop.id
        }
      }
      if (progress > 0.96) {
        current = stops[stops.length - 1].id
      }
      setActiveId(prev => (prev === current ? prev : current))
    }

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(updateFromScroll)
      }
    }

    updateFromScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll, { passive: true })

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [stops])

  // Slide & morph the active pill + auto-scroll active item into view inside track
  const syncPillPosition = () => {
    const track = trackRef.current
    const activeBtn = itemRefs.current[activeId]
    if (!track || !activeBtn) return

    setPillStyle({
      x: activeBtn.offsetLeft,
      width: activeBtn.offsetWidth,
      ready: true,
    })

    // Keep active route smoothly centered when track is horizontally scrollable
    const targetScrollLeft =
      activeBtn.offsetLeft - track.clientWidth / 2 + activeBtn.offsetWidth / 2
    track.scrollTo({
      left: Math.max(0, targetScrollLeft),
      behavior: 'smooth',
    })
  }

  useLayoutEffect(() => {
    syncPillPosition()
  }, [activeId, isVisible])

  useEffect(() => {
    window.addEventListener('resize', syncPillPosition, { passive: true })
    return () => window.removeEventListener('resize', syncPillPosition)
  }, [activeId])

  const scrollToSection = (id: string) => {
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  return (
    <nav
      className={`scroll-route-dock ${isVisible ? 'is-visible' : ''}`}
      aria-label="Scroll section navigation"
      aria-hidden={!isVisible}
    >
      <div className="scroll-route-capsule">
        {/* Mini Brand Scroll-to-Top Trigger */}
        <button
          type="button"
          className="scroll-route-brand"
          onClick={() => scrollToSection('home')}
          title="Back to top"
          aria-label="VERBORA back to top"
        >
          <img
            src="/assets/verbora-symbol-nav-dark.png"
            alt=""
            aria-hidden="true"
            width={22}
            height={22}
          />
        </button>

        {/* Scrollable Morphing Route Track */}
        <div ref={trackRef} className="scroll-route-track">
          <span
            className={`scroll-route-active-pill ${pillStyle.ready ? 'is-ready' : ''}`}
            aria-hidden="true"
            style={{
              width: `${pillStyle.width}px`,
              transform: `translate3d(${pillStyle.x}px, 0, 0)`,
            }}
          />

          {stops.map(stop => {
            const isActive = activeId === stop.id
            return (
              <button
                key={stop.id}
                ref={el => {
                  itemRefs.current[stop.id] = el
                }}
                type="button"
                className={`scroll-route-item ${isActive ? 'is-active' : ''}`}
                onClick={() => scrollToSection(stop.id)}
              >
                {stop.label}
              </button>
            )
          })}
        </div>

        {/* Right Quick Actions */}
        <div className="scroll-route-actions">
          {showContestCta && (
            <Link to="/contest" className="scroll-route-contest-btn" title="Join Live Contest">
              <Trophy size={13} />
              <span>Contest</span>
            </Link>
          )}
          <button type="button" className="scroll-route-demo-btn" onClick={onDemo}>
            <CalendarDays size={13} />
            <span>Demo</span>
          </button>
        </div>

        {/* Continuous Scroll Progress Indicator */}
        <div className="scroll-route-progress-track" aria-hidden="true">
          <div
            className="scroll-route-progress-fill"
            style={{ transform: `scaleX(${scrollProgress.toFixed(4)})` }}
          />
        </div>
      </div>
    </nav>
  )
}
