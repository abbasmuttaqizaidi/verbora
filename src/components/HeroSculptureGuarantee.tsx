import { useRef } from 'react'

/**
 * Interactive 3D Communication Gym & Confidence Guarantee sculpture stage.
 * Uses a 3D spatial swing-in entrance reveal and subtle pointer tilt on hover,
 * remaining completely calm and clean once settled.
 */
export function HeroSculptureGuarantee() {
  const stageRef = useRef<HTMLDivElement | null>(null)

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    if (!rect.width || !rect.height) return
    const px = (e.clientX - rect.left) / rect.width
    const py = (e.clientY - rect.top) / rect.height
    const rx = (0.5 - py) * 7
    const ry = (px - 0.5) * 9
    el.style.setProperty('--sculp-rx', `${rx.toFixed(2)}deg`)
    el.style.setProperty('--sculp-ry', `${ry.toFixed(2)}deg`)
    el.classList.add('is-tilting')
  }

  const handlePointerLeave = () => {
    const el = stageRef.current
    if (!el) return
    el.style.setProperty('--sculp-rx', '0deg')
    el.style.setProperty('--sculp-ry', '0deg')
    el.classList.remove('is-tilting')
  }

  return (
    <aside
      className="hero-sculp-wrap"
      aria-label="Communication Gym (5 Days per week, 6–12 Members per Batch) and Our Confidence Guarantee (15 days, Get 15% Course Fee Refund)"
    >
      <div
        ref={stageRef}
        className="hero-sculp-stage"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
      >
        <div className="hero-sculp-ambient-glow" aria-hidden="true" />
        <img
          src="/assets/hero-confidence-sculpture.png?v=2"
          alt="VERBORA Communication Gym (5 Days per week, 6-12 Members per Batch) and Our Confidence Guarantee (15 days, Get 15% Course Fee Refund. Your Learning. Our Responsibility.)"
          className="hero-sculp-exact-img"
          width={1536}
          height={1024}
          loading="eager"
          decoding="async"
          fetchPriority="high"
        />
      </div>
    </aside>
  )
}
