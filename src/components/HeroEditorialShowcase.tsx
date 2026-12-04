import { useRef } from 'react'
import { ArrowUpRight, CheckCircle2, Mic2, ShieldCheck, Sparkles, UsersRound } from 'lucide-react'

interface HeroEditorialShowcaseProps {
  onDemo: () => void
}

/**
 * Crisp Light Editorial 3D-tilting Bento Showcase for the Hero right column.
 * Combines the 15-Day Confidence Guarantee, 80% Speaking-First metrics, and a
 * subtle animated voice-wave bar with interactive 3D pointer tilt.
 */
export function HeroEditorialShowcase({ onDemo }: HeroEditorialShowcaseProps) {
  const stageRef = useRef<HTMLDivElement | null>(null)

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * 14
    const ry = (px - 0.5) * 16
    el.style.setProperty('--hx-rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--hx-ry', `${ry.toFixed(2)}deg`)
    el.style.setProperty('--hx-gx', `${(px * 100).toFixed(1)}%`)
    el.style.setProperty('--hx-gy', `${(py * 100).toFixed(1)}%`)
    el.classList.add('is-tilting')
  }

  const handlePointerLeave = () => {
    const el = stageRef.current
    if (!el) return
    el.style.setProperty('--hx-rx', '3deg')
    el.style.setProperty('--hx-ry', '-6deg')
    el.classList.remove('is-tilting')
  }

  return (
    <aside
      className="hero-v2-showcase-wrap"
      aria-label="VERBORA Confidence Guarantee and Speaking Methodology"
    >
      <div
        ref={stageRef}
        className="hero-v2-showcase-card hero-v2-showcase-3d"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="hero-v2-glare" aria-hidden="true" />

        {/* Floating 3D Pop-Out Badge */}
        <div className="hero-v2-3d-float-chip" aria-hidden="true">
          <Sparkles size={13} />
          <span>80% Speaking</span>
        </div>

        {/* Top Header Strip */}
        <div className="hero-v2-card-head">
          <span className="hero-v2-guarantee-pill">
            <ShieldCheck size={14} />
            <span>15-Day Confidence Guarantee</span>
          </span>
          <span className="hero-v2-live-chip">
            <span className="hero-v2-live-dot" aria-hidden="true" />
            <span>Live Coaching</span>
          </span>
        </div>

        {/* Highlight Guarantee Callout */}
        <div className="hero-v2-guarantee-banner">
          <div className="hero-v2-guarantee-main">
            <strong>15% Fee Refund</strong>
            <span>If you don’t feel more confident in 15 days</span>
          </div>
          <div className="hero-v2-voice-bars" aria-hidden="true">
            <i />
            <i />
            <i />
            <i />
            <i />
          </div>
        </div>

        {/* Speaking-First Metrics Grid */}
        <div className="hero-v2-metrics-grid">
          <div className="hero-v2-metric-tile">
            <span className="hero-v2-metric-icon">
              <Mic2 size={16} />
            </span>
            <div>
              <strong>80% Speaking</strong>
              <small>Active voice practice every session</small>
            </div>
          </div>

          <div className="hero-v2-metric-tile">
            <span className="hero-v2-metric-icon">
              <UsersRound size={16} />
            </span>
            <div>
              <strong>12,000+ Alumni</strong>
              <small>Working pros &amp; graduates</small>
            </div>
          </div>
        </div>

        {/* Checklist */}
        <ul className="hero-v2-checklist">
          <li>
            <CheckCircle2 size={15} />
            <span>1-on-1 Diagnostic &amp; Personal Fluency Roadmap</span>
          </li>
          <li>
            <CheckCircle2 size={15} />
            <span>Real-time feedback on clarity, tone &amp; pacing</span>
          </li>
          <li>
            <CheckCircle2 size={15} />
            <span>New interactive cohorts start every Monday</span>
          </li>
        </ul>

        {/* Bottom CTA Strip */}
        <button type="button" className="hero-v2-card-cta" onClick={onDemo}>
          <span className="hero-v2-card-cta-left">
            <Sparkles size={15} />
            <span>Book Free 1-on-1 Assessment</span>
          </span>
          <ArrowUpRight size={16} />
        </button>
      </div>
    </aside>
  )
}
