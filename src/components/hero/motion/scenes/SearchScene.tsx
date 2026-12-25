import { useState } from 'react'
import { useMotionValueEvent, type MotionValue } from 'motion/react'
import { getSceneBounds, STAGE_COPY, TYPING_SCHEDULE } from '../motion.config'
import { AnimatedSearchInput } from '../elements/AnimatedSearchInput'

interface SearchSceneProps {
  elapsedMV: MotionValue<number>
}

export function SearchScene({ elapsedMV }: SearchSceneProps) {
  const [typedCount, setTypedCount] = useState(0)
  const [isClicked, setIsClicked] = useState(false)

  const { end } = getSceneBounds('search')

  useMotionValueEvent(elapsedMV, 'change', ms => {
    let count = 0
    for (let i = 0; i < TYPING_SCHEDULE.length; i++) {
      if (ms >= TYPING_SCHEDULE[i]) count = i + 1
      else break
    }
    if (count !== typedCount) setTypedCount(count)
    const clickedNow = ms >= end - 360 && ms < end
    if (clickedNow !== isClicked) setIsClicked(clickedNow)
  })

  const isReady = typedCount >= STAGE_COPY.searchQuestion.length

  return (
    <div className="vhm-scene vhm-scene-search">
      <AnimatedSearchInput
        text={STAGE_COPY.searchQuestion.slice(0, typedCount)}
        showCaret={true}
        isReady={isReady}
        isClicked={isClicked}
      />
    </div>
  )
}
