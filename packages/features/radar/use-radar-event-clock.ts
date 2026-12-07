import { useEffect } from "react"
import { useEventClock } from "../events/use-event-clock"
import { useRadarStore } from "./use-radar-store"

export function useRadarEventClock() {
  const events = useRadarStore((state) => state.nearbyEvents)
  const pruneExpiredEvents = useRadarStore((state) => state.pruneExpiredEvents)
  const now = useEventClock(events)

  useEffect(() => {
    pruneExpiredEvents(now)
  }, [now, pruneExpiredEvents])

  return now
}
