import { useEffect, useState } from "react"
import { eventService } from "@radar/api"
import type { IEventResponse } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"

export function useEventDetails(event: IEventResponse, loadDetails: boolean) {
  const token = useAuthStore((state) => state.token)
  const eventId = event.eventId
  const [loaded, setLoaded] = useState<{ token: string; event: IEventResponse }>()

  useEffect(() => {
    if (!loadDetails || !token) return
    let active = true
    void eventService.getEventById(eventId).then(
      (details) => { if (active && details.eventId === eventId) setLoaded({ token, event: details }) },
      () => {},
    )
    return () => { active = false }
  }, [eventId, loadDetails, token])

  if (!loadDetails || !loaded || loaded.token !== token || loaded.event.eventId !== eventId) return event
  return { ...event, ...loaded.event, distance: event.distance ?? loaded.event.distance }
}
