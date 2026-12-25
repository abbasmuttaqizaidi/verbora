import { useState } from 'react'
import { useMotionValueEvent, type MotionValue } from 'motion/react'
import { getSceneBounds, STAGE_COPY } from '../motion.config'
import { AnimatedSearchInput } from '../elements/AnimatedSearchInput'
import { ConversationBubble } from '../elements/ConversationBubble'

interface StruggleSceneProps {
  elapsedMV: MotionValue<number>
}

export function StruggleScene({ elapsedMV }: StruggleSceneProps) {
  const [converging, setConverging] = useState(false)
  const { end } = getSceneBounds('struggle')

  useMotionValueEvent(elapsedMV, 'change', ms => {
    const next = ms >= end - 240
    if (next !== converging) setConverging(next)
  })

  return (
    <div className="vhm-scene vhm-scene-struggle">
      <div className="vhm-struggle-top">
        <AnimatedSearchInput
          text={STAGE_COPY.searchQuestion}
          showCaret={false}
          isReady={true}
          isClicked={false}
          compact={true}
        />
      </div>

      <div className="vhm-struggle-cards">
        {STAGE_COPY.struggleCards.map((text, idx) => (
          <ConversationBubble
            key={text}
            text={text}
            index={idx}
            elapsedMV={elapsedMV}
            converging={converging}
          />
        ))}
      </div>
    </div>
  )
}
