import { motion, useTransform, type MotionValue } from 'motion/react'

interface VoiceWaveformProps {
  elapsedMV: MotionValue<number>
  /** 0 = flat/resting, 1 = full smooth voice activity */
  amplitude?: number
  bars?: number
  tone?: 'soft' | 'bright' | 'navy'
  height?: number
  className?: string
  layoutId?: string
}

interface WaveBarProps {
  index: number
  total: number
  elapsedMV: MotionValue<number>
  amplitude: number
  maxBarHeight: number
  x: number
  centerY: number
  fill: string
}

function WaveBar({
  index,
  total,
  elapsedMV,
  amplitude,
  maxBarHeight,
  x,
  centerY,
  fill,
}: WaveBarProps) {
  const half = (total - 1) / 2
  const normDist = half > 0 ? Math.abs(index - half) / half : 0
  // Smooth symmetrical bell envelope
  const envelope = Math.pow(Math.max(0.14, Math.cos(normDist * Math.PI * 0.48)), 1.45)

  const scaleY = useTransform(elapsedMV, ms => {
    const t = ms * 0.0046
    const wave =
      0.5 +
      0.32 * Math.sin(t + index * 0.52) +
      0.18 * Math.cos(t * 0.72 - index * 0.34)
    const minScale = 0.14
    const target = minScale + envelope * Math.max(0.08, wave) * amplitude
    return Math.max(minScale, Math.min(1, target))
  })

  return (
    <motion.rect
      x={x}
      y={centerY - maxBarHeight / 2}
      width={4}
      height={maxBarHeight}
      rx={2}
      fill={fill}
      style={{
        scaleY,
        transformOrigin: `${x + 2}px ${centerY}px`,
      }}
    />
  )
}

/**
 * Reusable symmetrical SVG voice waveform (purely decorative, zero mic access).
 * Synchronized to the centralized `elapsedMV` MotionValue so it freezes accurately on pause.
 */
export function VoiceWaveform({
  elapsedMV,
  amplitude = 0.85,
  bars = 32,
  tone = 'soft',
  height = 56,
  className,
  layoutId,
}: VoiceWaveformProps) {
  const gap = 8
  const width = (bars - 1) * gap + 4
  const centerY = height / 2
  const maxBarHeight = height - 8
  const fill =
    tone === 'bright'
      ? '#60A5FA'
      : tone === 'navy'
        ? '#2563EB'
        : '#A8D8FF'

  return (
    <motion.div
      layoutId={layoutId}
      className={`vhm-waveform-wrap ${className ?? ''}`}
      aria-hidden="true"
    >
      <svg
        width="100%"
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        fill="none"
        preserveAspectRatio="xMidYMid meet"
      >
        {Array.from({ length: bars }).map((_, index) => (
          <WaveBar
            key={index}
            index={index}
            total={bars}
            elapsedMV={elapsedMV}
            amplitude={amplitude}
            maxBarHeight={maxBarHeight}
            x={index * gap}
            centerY={centerY}
            fill={fill}
          />
        ))}
      </svg>
    </motion.div>
  )
}
