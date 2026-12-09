import { useEffect, useState } from "react"
import { eventService } from "@radar/api"
import type { IEventResponse } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { canManageEvent } from "./event-source"
import { useEventsStore } from "./use-events-store"

export function useEventForEdit(id?: string) {
  const userId = useAuthStore((state) => state.user?.userId)
  const cached = useEventsStore((state) =>
    state.myEvents.find((event) => event.eventId === id)
      ?? state.events.find((event) => event.eventId === id),
  )
  const [remote, setRemote] = useState<{ id: string; event?: IEventResponse }>()

  useEffect(() => {
    if (!id || cached) return
    let active = true
    eventService.getEventById(id).then(
      (event) => { if (active) setRemote({ id, event }) },
      () => { if (active) setRemote({ id }) },
    )
    return () => { active = false }
  }, [id, cached])

  const event = cached ?? (remote?.id === id ? remote?.event : undefined)
  return {
    event: canManageEvent(event, userId, "canEdit") ? event : undefined,
    loading: !!id && !cached && remote?.id !== id,
  }
}
