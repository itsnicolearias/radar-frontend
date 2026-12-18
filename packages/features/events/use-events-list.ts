import { useEffect, useState } from "react"
import { create } from "zustand"
import { eventService } from "@radar/api"
import type { IEventResponse, PlaceCoordinates, ActivityType } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { useSearchRadiusStore } from "../radar/use-search-radius"
import { useSocketEvent } from "../socket/use-socket"
import { useEventsStore } from "./use-events-store"
import { useEventClock } from "./use-event-clock"
import { dateRange, ended, published } from "./agenda"
import { matchesEventCategory, categoryKeys } from "./event-editor-messages"

export const eventListCategories = ["music", "food", "art", "sports", "social"] as const
export type Filters = {
  scope: "public" | "owned" | "joined"
  eventType?: ActivityType
  category?: string
  zone: string
  city: string
  date: string
  availability?: "open" | "full"
  location?: PlaceCoordinates
}
const defaults: Filters = { scope: "public", city: "Santa Fe", date: "", zone: "" }
const useAgenda = create<{ filters: Filters; pages: number; offset: number }>(() => ({
  filters: defaults,
  pages: 1,
  offset: 0,
}))
export function invalidateEvents() {
  useEventsStore.setState((s) => ({ revision: s.revision + 1 }))
}
useAuthStore.subscribe(({ token }, prev) => {
  if (token !== prev.token) {
    useEventsStore.getState().reset()
    useAgenda.setState({ filters: defaults, pages: 1, offset: 0 })
  }
})
export function useRefresh(active = true) {
  const [refresh, set] = useState(0)
  useEffect(() => {
    if (!active) return
    const tick = () => set((n) => n + 1)
    const timer = setInterval(tick, 60000)
    if (typeof window !== "undefined") window.addEventListener?.("focus", tick)
    return () => {
      clearInterval(timer)
      if (typeof window !== "undefined") window.removeEventListener?.("focus", tick)
    }
  }, [active])
  useSocketEvent("events:changed", invalidateEvents)
  return { refresh, reload: () => set((n) => n + 1) }
}
const limit = 20
export function useEventsList(enabled = true) {
  const filters = useAgenda((s) => s.filters),
    pages = useAgenda((s) => s.pages)
  const { token, user, hydrated } = useAuthStore()
  const { events, myEvents, setEvents, setMyEvents, revision } = useEventsStore()
  const { radius, limit: max, setRadius, checkLimit, applyLimitError } = useSearchRadiusStore()
  const { refresh, reload } = useRefresh(enabled)
  const [status, setStatus] = useState("loading")
  const [more, setMore] = useState(false)
  const own = filters.scope !== "public"
  const rows = own ? myEvents : events
  const now = useEventClock(rows)
  const change = (patch: Partial<Filters>) => {
    useAgenda.setState({ filters: { ...filters, ...patch }, pages: 1, offset: 0 })
    setEvents([])
    setMyEvents([])
    setMore(false)
    setStatus("loading")
  }
  useEffect(() => {
    if (!enabled || !hydrated) return
    let active = true
    const { location, category, eventType, availability, city, date, zone } = filters
    if (!own && token && location) void checkLimit(token, location)
    async function fetchPages() {
      setStatus("loading")
      if (own && !user?.userId) return
      const results = new Map<string, IEventResponse>()
      let total = 0
      const aliases = categoryKeys(category)
      for (const alias of aliases) {
        for (let page = 1; page <= pages; page++) {
          const query = own
            ? { scope: filters.scope === "joined" ? ("joined" as const) : ("organized" as const) }
            : {
                availability,
                zone: zone.trim() || undefined,
                ...dateRange(date),
                ...(location
                  ? { ...location, radius: token ? radius : Math.min(radius, 10000) }
                  : { city: city.trim() || "Santa Fe" }),
              }
          const { rows, count } = await eventService.getAllEvents({
            page,
            limit,
            eventType,
            category: alias,
            ...query,
          })
          if (!active) return
          for (const row of rows) {
            if (
              own
                ? filters.scope === "joined"
                  ? row.myParticipation === "joined"
                  : row.userId === user?.userId || row.myParticipation === "organizer"
                : published(row)
            )
              results.set(row.eventId, row)
          }
          if (page === 1) total += count
          if (!rows.length || page * limit >= count) break
        }
      }
      const merged = [...results.values()]
      if (aliases.length > 1) {
        const compare = (e: IEventResponse) =>
          location && !own ? e.distance ?? Infinity : Date.parse(e.nextSession ?? e.startDate)
        merged.sort((a, b) => compare(a) - compare(b) || a.eventId.localeCompare(b.eventId))
      }
      const visible = merged.slice(0, limit * pages)
      if (own) setMyEvents(visible)
      else setEvents(visible)
      setMore(pages * limit < total)
      if (active) setStatus("ready")
    }
    const timer = setTimeout(
      () =>
        fetchPages().catch((err) => {
          if (active) {
            if (token) applyLimitError(err, token)
            if (own) setMyEvents([])
            else setEvents([])
            setMore(false)
            setStatus("error")
          }
        }),
      180,
    )
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [filters, pages, radius, token, hydrated, user?.userId, revision, refresh, enabled])
  return {
    filters,
    change,
    radius,
    setRadius,
    radii: [2000, 5000, 10000, 20000, 30000, 50000].filter((x) => x <= (token ? max : 10000)),
    events: rows.filter(
      (e) =>
        !ended(e, now) &&
        (!own
          ? published(e)
          : (!filters.eventType || e.eventType === filters.eventType) &&
            (!filters.category || matchesEventCategory(e.category, filters.category))),
    ),
    status,
    more,
    reload,
    loadMore: () => useAgenda.setState({ pages: pages + 1 }),
    offset: useAgenda.getState().offset,
    remember: (offset: number) => useAgenda.setState({ offset }),
  }
}
