"use client"

import { useLayoutEffect, useRef, type PropsWithChildren } from "react"
import { useReducedMotion } from "./use-reduced-motion"
import { feedbackFrames, feedbackMotion as m, type FeedbackProps } from "./feedback-motion"

export function FeedbackView({ cue, claim, effect, children, className }: PropsWithChildren<FeedbackProps & { className?: string }>) {
  const reduced = useReducedMotion()
  const view = useRef<HTMLDivElement>(null)
  const previous = useRef<typeof cue>(undefined)
  const active = useRef<Animation | undefined>(undefined)

  useLayoutEffect(() => {
    if (reduced) active.current?.cancel()
    if (cue === undefined || previous.current === cue) return
    previous.current = cue
    const fresh = !claim || claim(cue)
    if (!fresh || reduced || document.hidden) return

    const { opacity, scale, y } = feedbackFrames[effect]
    active.current?.cancel()
    active.current = view.current?.animate(
      [{ opacity, transform: `translateY(${y}px) scale(${scale})` }, { opacity: 1, transform: "none" }],
      { duration: effect === "unread" ? m.pulseMs : m.entryMs, easing: "ease-out" },
    )
  }, [cue, claim, effect, reduced])

  return <div ref={view} className={className} data-feedback={effect}>{children}</div>
}
