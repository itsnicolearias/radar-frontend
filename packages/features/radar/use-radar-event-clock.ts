import { useEffect, useState } from "react"
import { radarEventEnd } from "../events/radar-event-status"
import { useRadarStore } from "./use-radar-store"

export function useRadarEventClock() {
  const events = useRadarStore((state) => state.nearbyEvents)
  const pruneExpiredEvents = useRadarStore((state) => state.pruneExpiredEvents)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>

    function update() {
      const time = Date.now()
      pruneExpiredEvents(time)
      setNow(time)

      let nextUpdate = Infinity
      for (const event of events) {
        for (const boundary of [Date.parse(event.startDate), radarEventEnd(event)]) {
          if (boundary > time) nextUpdate = Math.min(boundary, nextUpdate)
        }
      }
      if (Number.isFinite(nextUpdate)) {
        timer = setTimeout(update, Math.min(nextUpdate - time, 2_147_483_647))
      }
    }

    update()
    return () => clearTimeout(timer)
  }, [events, pruneExpiredEvents])

  return now
}
