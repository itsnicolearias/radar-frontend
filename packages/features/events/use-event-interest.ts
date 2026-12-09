import { useRef, useState } from "react"
import { eventService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { useInteractionCues } from "../ui/use-interaction-cues"
import { useEventsStore } from "./use-events-store"

export function useEventInterest(onError: () => void) {
  const { play, claim, cueFor } = useInteractionCues("event-interest")
  const inFlight = useRef(new Set<string>())
  const [pending, setPending] = useState<ReadonlySet<string>>(new Set())

  const changeInterest = async (eventId: string, isInterested: boolean) => {
    const { user, token } = useAuthStore.getState()
    if (!user?.userId || inFlight.current.has(eventId)) return

    inFlight.current.add(eventId)
    setPending(new Set(inFlight.current))
    try {
      if (isInterested) await eventService.unmarkInterest(eventId)
      else await eventService.markInterest(eventId)
      if (token !== useAuthStore.getState().token) return
      useEventsStore.getState().setInterest(eventId, user.userId, !isInterested)
      play(eventId)
    } catch (error) {
      console.error("[events] Error updating interest:", error)
      if (token === useAuthStore.getState().token) onError()
    } finally {
      inFlight.current.delete(eventId)
      setPending(new Set(inFlight.current))
    }
  }
  return { changeInterest, pending, claimInterest: claim, interestCue: cueFor }
}
