interface ExperienceFallbackProps {
  reason?: 'no-webgl' | 'reduced-motion'
}

/**
 * Accessible non-WebGL architectural fallback rendering a calm sculptural
 * silhouette on the same soft ivory canvas so content remains readable and complete.
 */
export function ExperienceFallback({ reason = 'no-webgl' }: ExperienceFallbackProps) {
  return (
    <div
      className="exp-canvas-layer exp-fallback-wrap"
      aria-hidden="true"
      data-fallback-reason={reason}
    >
      <div className="exp-fallback-halo" />
      <svg
        className="exp-fallback-svg"
        viewBox="0 0 420 260"
        fill="none"
        preserveAspectRatio="xMidYMid meet"
      >
        {Array.from({ length: 24 }).map((_, idx) => {
          const t = idx / 23
          const env = Math.sin(t * Math.PI)
          const x = 36 + t * 348
          const h = 28 + 135 * Math.pow(env, 0.8) + 18 * Math.abs(Math.sin(t * Math.PI * 2.5))
          const y = 130 - h / 2 + Math.sin(t * Math.PI * 1.6) * 16
          const isCobalt = idx >= 10 && idx <= 13
          const isBronze = idx === 6 || idx === 17
          const fill = isCobalt ? '#1b4d89' : isBronze ? '#a67b3b' : '#e4ddd0'
          const opacity = isCobalt ? 0.42 : isBronze ? 0.45 : 0.72
          return (
            <rect
              key={idx}
              x={x}
              y={y}
              width={8}
              height={h}
              rx={4}
              fill={fill}
              opacity={opacity}
            />
          )
        })}
      </svg>
    </div>
  )
}
