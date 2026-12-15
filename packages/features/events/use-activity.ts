import { useEffect, useRef, useState } from "react"
import { eventService } from "@radar/api"
import type { IEventResponse } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { useEventsStore } from "./use-events-store"
import { useRefresh, invalidateEvents } from "./use-events-list"
import { published, ended, failure } from "./agenda"
import { canEditOwnEvent, canManageEvent } from "./event-source"

export function useActivity(
  id: string,
  en: boolean,
  active: boolean,
  login: () => void,
  back: () => void,
  open: (url: string) => Promise<unknown> | void,
) {
  const { user, token, hydrated } = useAuthStore()
  const [record, set] = useState<{ event?: IEventResponse; session: string | null; id: string }>()
  const { refresh, reload } = useRefresh(active)
  const revision = useEventsStore((s) => s.revision)
  const [busy, setBusy] = useState(false),
    lock = useRef(false)
  const [notice, say] = useState(""),
    [reason, write] = useState("")
  const [members, show] = useState<Awaited<ReturnType<typeof eventService.participants>>>()
  const [clock, tick] = useState(Date.now)
  const current = record?.id === id && record.session === token
  const event = current ? record?.event : undefined
  const closed = event && ended(event, clock)
  const plan = event?.eventType === "plan"
  const organizer = event?.myParticipation === "organizer"
  const joined = event?.myParticipation === "joined"
  const member = joined || organizer
  const interested = event?.isInterested ?? event?.InterestedUsers?.some((u) => u.userId === user?.userId)
  useEffect(() => {
    if (!active || !hydrated) return
    let live = true
    show(undefined)
    set(undefined)
    eventService.getEventById(id).then(
      (e) => {
        if (!live) return
        const allowed =
          e.eventId === id &&
          (published(e) ||
            (!!token &&
              canEditOwnEvent(e, user?.userId) &&
              !["cancelled", "canceled"].includes(e.publicationStatus ?? "")))
        set({ event: allowed ? e : undefined, id, session: token })
        tick(Date.now())
      },
      () => {
        if (live) set({ id, session: token })
      },
    )
    return () => {
      live = false
    }
  }, [id, active, hydrated, token, user?.userId, refresh, revision])
  useEffect(() => {
    if (!event?.endDate) return
    const ms = Date.parse(event.endDate) - Date.now()
    if (ms > 0 && ms < 2147483647) {
      const t = setTimeout(() => tick(Date.now()), ms + 1)
      return () => clearTimeout(t)
    }
  }, [event])
  async function run(action: string) {
    if (!event || lock.current) return
    if (!token) return login()
    lock.current = true
    setBusy(true)
    say("")
    const valid = () => useAuthStore.getState().token === token
    try {
      switch (action) {
        case "members": {
          const list = await eventService.participants(id)
          if (valid()) show(list)
          return
        }
        case "group":
          await eventService.openGroup(id, (url) => {
            if (valid()) return open(url)
          })
          return
        case "report":
          await eventService.report(id, reason.trim())
          write("")
          say(en ? "Report sent" : "Reporte enviado")
          return
        case "cancel":
        case "delete":
          if (action === "cancel") await eventService.cancel(id)
          else await eventService.deleteEvent(id)
          if (valid()) {
            useEventsStore.getState().removeEvent(id)
            back()
          }
          return
        case "interest":
          if (interested) await eventService.unmarkInterest(id)
          else await eventService.markInterest(id)
          break
        case "join":
        case "leave": {
          const summary = await eventService.participation(id, action === "join")
          if (valid()) useEventsStore.getState().updateEvent(id, summary)
          return
        }
        default:
          return
      }
      if (valid()) invalidateEvents()
    } catch (error) {
      if (valid()) {
        say(failure(error, en))
        invalidateEvents()
      }
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return {
    event,
    loading: !current,
    notice,
    busy,
    run,
    reason,
    write,
    members: member && !closed ? members : undefined,
    closed,
    plan,
    organizer,
    member,
    joined,
    interested,
    reload,
    editable: canEditOwnEvent(event, user?.userId),
    deletable: canManageEvent(event, user?.userId, "canDelete"),
  }
}
