import { useCallback, useEffect, useRef, useState } from 'react'
import { useMotionValue, type MotionValue } from 'motion/react'
import {
  getSceneAtTime,
  getSceneBounds,
  INTRO_COMPLETE_AT_MS,
  SCENES,
  TOTAL_DURATION,
} from '../motion.config'
import type { SceneId } from '../motion.types'
import { usePageVisibility } from './usePageVisibility'

interface UseMotionTimelineOptions {
  isInViewport: boolean
  reducedMotion: boolean
  isHoverPaused?: boolean
  /** When set, fires once when the timeline reaches the end of Scene 06 instead of looping immediately */
  onSequenceComplete?: () => void
  completeAtMs?: number
}

export interface MotionTimelineController {
  activeScene: SceneId
  activeIndex: number
  isPlaying: boolean
  isUserPaused: boolean
  hasStartedManualPlayback: boolean
  /** Continuous elapsed time in ms [0 .. TOTAL_DURATION] — zero React re-renders per frame */
  elapsedMV: MotionValue<number>
  /** Normalized master progress [0 .. 1] */
  progressMV: MotionValue<number>
  /** Normalized progress within the active scene [0 .. 1] */
  sceneProgressMV: MotionValue<number>
  togglePlay: () => void
  replay: () => void
  seekToScene: (index: number) => void
}

/**
 * Single deterministic requestAnimationFrame + performance.now() timeline clock.
 * StrictMode-safe: cancels pending frames on unmount/re-run and preserves exact
 * elapsed position across pause/resume, tab hiding, and viewport exits.
 */
export function useMotionTimeline({
  isInViewport,
  reducedMotion,
  isHoverPaused = false,
  onSequenceComplete,
  completeAtMs = INTRO_COMPLETE_AT_MS,
}: UseMotionTimelineOptions): MotionTimelineController {
  const isTabVisible = usePageVisibility()
  const completedRef = useRef(false)
  const onCompleteRef = useRef(onSequenceComplete)
  onCompleteRef.current = onSequenceComplete

  const brandBounds = getSceneBounds('brand')
  const reducedRestingMs = brandBounds.start + Math.round((brandBounds.end - brandBounds.start) / 2)

  const [activeScene, setActiveScene] = useState<SceneId>(reducedMotion ? 'brand' : 'search')
  const [activeIndex, setActiveIndex] = useState<number>(reducedMotion ? SCENES.length - 1 : 0)
  const [isUserPaused, setIsUserPaused] = useState<boolean>(reducedMotion)
  const [hasStartedManualPlayback, setHasStartedManualPlayback] = useState(false)

  const elapsedMV = useMotionValue(reducedMotion ? reducedRestingMs : 0)
  const progressMV = useMotionValue(reducedMotion ? reducedRestingMs / TOTAL_DURATION : 0)
  const sceneProgressMV = useMotionValue(reducedMotion ? 0.5 : 0)

  const elapsedRef = useRef<number>(reducedMotion ? reducedRestingMs : 0)
  const activeSceneRef = useRef<SceneId>(reducedMotion ? 'brand' : 'search')
  const lastFrameTsRef = useRef<number | null>(null)
  const rafRef = useRef<number | null>(null)

  const shouldRun =
    !isUserPaused &&
    !isHoverPaused &&
    isInViewport &&
    isTabVisible &&
    (!reducedMotion || hasStartedManualPlayback)

  // Keep reduced-motion initial resting frame in sync if preference changes before manual play
  useEffect(() => {
    if (reducedMotion && !hasStartedManualPlayback) {
      setIsUserPaused(true)
      elapsedRef.current = reducedRestingMs
      elapsedMV.set(reducedRestingMs)
      progressMV.set(reducedRestingMs / TOTAL_DURATION)
      sceneProgressMV.set(0.5)
      activeSceneRef.current = 'brand'
      setActiveScene('brand')
      setActiveIndex(SCENES.length - 1)
    }
  }, [reducedMotion, hasStartedManualPlayback, reducedRestingMs, elapsedMV, progressMV, sceneProgressMV])

  const syncFromElapsed = useCallback(
    (ms: number) => {
      const wrapped = ((ms % TOTAL_DURATION) + TOTAL_DURATION) % TOTAL_DURATION
      elapsedRef.current = wrapped
      elapsedMV.set(wrapped)
      progressMV.set(wrapped / TOTAL_DURATION)

      const { scene, index } = getSceneAtTime(wrapped)
      const span = Math.max(1, scene.end - scene.start)
      sceneProgressMV.set(Math.max(0, Math.min(1, (wrapped - scene.start) / span)))

      if (scene.id !== activeSceneRef.current) {
        activeSceneRef.current = scene.id
        setActiveScene(scene.id)
        setActiveIndex(index)
      }
    },
    [elapsedMV, progressMV, sceneProgressMV]
  )

  useEffect(() => {
    if (!shouldRun) {
      lastFrameTsRef.current = null
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      return
    }

    const tick = (now: number) => {
      if (lastFrameTsRef.current == null) {
        lastFrameTsRef.current = now
      }
      // Clamp frame delta to avoid huge jumps after tab switch / debugger pause
      const delta = Math.min(64, Math.max(0, now - lastFrameTsRef.current))
      lastFrameTsRef.current = now

      const nextMs = elapsedRef.current + delta
      if (
        onCompleteRef.current &&
        !completedRef.current &&
        nextMs >= completeAtMs
      ) {
        completedRef.current = true
        onCompleteRef.current()
        return
      }

      syncFromElapsed(nextMs)
      rafRef.current = window.requestAnimationFrame(tick)
    }

    rafRef.current = window.requestAnimationFrame(tick)
    return () => {
      lastFrameTsRef.current = null
      if (rafRef.current != null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [shouldRun, syncFromElapsed, completeAtMs])

  const togglePlay = useCallback(() => {
    setIsUserPaused(prev => {
      const nextPaused = !prev
      if (!nextPaused) {
        setHasStartedManualPlayback(true)
        lastFrameTsRef.current = null
      }
      return nextPaused
    })
  }, [])

  const replay = useCallback(() => {
    lastFrameTsRef.current = null
    setHasStartedManualPlayback(true)
    setIsUserPaused(false)
    syncFromElapsed(0)
  }, [syncFromElapsed])

  const seekToScene = useCallback(
    (index: number) => {
      const safe = Math.max(0, Math.min(SCENES.length - 1, index))
      lastFrameTsRef.current = null
      syncFromElapsed(SCENES[safe].start)
    },
    [syncFromElapsed]
  )

  return {
    activeScene,
    activeIndex,
    isPlaying: shouldRun,
    isUserPaused,
    hasStartedManualPlayback,
    elapsedMV,
    progressMV,
    sceneProgressMV,
    togglePlay,
    replay,
    seekToScene,
  }
}
