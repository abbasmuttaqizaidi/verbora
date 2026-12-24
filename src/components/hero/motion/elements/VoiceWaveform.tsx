import { useId } from 'react'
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
  // Smooth symmetrical bell envelope with more expressive center peak
  const envelope = Math.pow(Math.max(0.12, Math.cos(normDist * Math.PI * 0.49)), 1.25)

  const scaleY = useTransform(elapsedMV, ms => {
    const t = ms * 0.0048
    const wave =
      0.52 +
      0.32 * Math.sin(t + index * 0.54) +
      0.16 * Math.cos(t * 0.78 - index * 0.36)
    const minScale = 0.1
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
  const gradId = `vhm-wave-${useId().replace(/:/g, '')}`
  const gap = 8
  const width = (bars - 1) * gap + 4
  const centerY = height / 2
  const maxBarHeight = height - 6
  const stopStart = tone === 'bright' ? '#04a8eb' : tone === 'navy' ? '#06265b' : '#7dd3fc'
  const stopMid = tone === 'bright' ? '#38bdf8' : tone === 'navy' ? '#075bb9' : '#38bdf8'
  const stopEnd = tone === 'bright' ? '#7dd3fc' : tone === 'navy' ? '#04a8eb' : '#93c5fd'
  const fill = `url(#${gradId})`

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
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2={width} y2="0" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={stopStart} stopOpacity="0.72" />
            <stop offset="50%" stopColor={stopMid} stopOpacity="1" />
            <stop offset="100%" stopColor={stopEnd} stopOpacity="0.72" />
          </linearGradient>
        </defs>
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
