import { useCallback, useRef, useState } from "react"

export function useInteractionCues(scope: string) {
  const [cues, setCues] = useState<Record<string, number>>({})
  const pending = useRef(new Set<number>())
  const sequence = useRef(0)

  const play = useCallback((id: string) => {
    const key = JSON.stringify([scope, id])
    const cue = ++sequence.current
    pending.current.add(cue)
    setCues((previous) => ({ ...previous, [key]: cue }))
  }, [scope])

  const claim = useCallback((cue: string | number) => typeof cue === "number" && pending.current.delete(cue), [])
  const cueFor = (id: string) => cues[JSON.stringify([scope, id])]

  return { play, claim, cueFor }
}
