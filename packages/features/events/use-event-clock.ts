import { useEffect, useState } from "react"
import type { IEventResponse } from "@radar/types"
import { radarEventEnd } from "./radar-event-status"

export function useEventClock(events: IEventResponse[]) {
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>

    function update() {
      const time = Date.now()
      setNow(time)

      let nextUpdate = Infinity
      for (const event of events) {
        for (const boundary of [
          Date.parse(event.startDate),
          Date.parse(event.startDate) - 86400000,
          radarEventEnd(event),
          ...(event.schedule?.sessions ?? []).flatMap((s) => [
            Date.parse(s.endsAt),
            Date.parse(s.startsAt) - 86400000,
          ]),
        ]) {
          if (boundary > time) nextUpdate = Math.min(boundary, nextUpdate)
        }
      }
      if (Number.isFinite(nextUpdate)) {
        timer = setTimeout(update, Math.min(nextUpdate - time, 2_147_483_647))
      }
    }

    update()
    return () => clearTimeout(timer)
  }, [events])

  // A new result can arrive after the clock last ran.
  return Math.max(now, Date.now())
}
