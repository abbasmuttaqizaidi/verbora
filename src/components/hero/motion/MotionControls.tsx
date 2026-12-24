import { motion, type MotionValue } from 'motion/react'
import { Pause, Play, RotateCcw } from 'lucide-react'

interface MotionControlsProps {
  isPlaying: boolean
  isNavy: boolean
  progressMV: MotionValue<number>
  onTogglePlay: () => void
  onReplay: () => void
}

/**
 * Minimal bottom-right playback controls (not a video player bar).
 * Progress hairline binds directly to `progressMV` — zero React re-renders per frame.
 */
export function MotionControls({
  isPlaying,
  isNavy,
  progressMV,
  onTogglePlay,
  onReplay,
}: MotionControlsProps) {
  return (
    <div
      className={`vhm-controls ${isNavy ? 'is-navy' : 'is-light'}`}
      role="group"
      aria-label="Animation playback controls"
    >
      <div className="vhm-progress-track" aria-hidden="true">
        <motion.span
          className="vhm-progress-fill"
          style={{ scaleX: progressMV, transformOrigin: 'left center' }}
        />
      </div>

      <button
        type="button"
        className="vhm-ctrl-btn"
        onClick={onTogglePlay}
        aria-label={isPlaying ? 'Pause hero animation' : 'Play hero animation'}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? <Pause size={13} strokeWidth={2.2} /> : <Play size={13} strokeWidth={2.2} />}
      </button>

      <button
        type="button"
        className="vhm-ctrl-btn"
        onClick={onReplay}
        aria-label="Replay hero animation"
        title="Replay"
      >
        <RotateCcw size={13} strokeWidth={2.2} />
      </button>
    </div>
  )
}
