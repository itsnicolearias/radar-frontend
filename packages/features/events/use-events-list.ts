import { useEffect, useMemo, useState } from "react"
import { create } from "zustand"
import { eventService } from "@radar/api"
import type { IEventResponse, IEventsListResponse } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { useSearchRadius, useSearchRadiusStore } from "../radar/use-search-radius"
import { isCurrentSearchLocation } from "../radar/use-search-location"
import { distanceBetween, hasCoordinates, type Coordinates } from "./event-location"
import { matchesEventCategory } from "./event-editor-messages"
import { useEventClock } from "./use-event-clock"
import { isRadarEventExpired } from "./radar-event-status"
import { useEventsStore } from "./use-events-store"

export const eventListCategories = ["music", "food", "art", "sports", "social"] as const

const PAGE_SIZE = 20
const REVISIT_CACHE_MS = 30_000
const EMPTY_EVENTS: IEventResponse[] = []

type Scope = { userId: string; token: string; revision: number } & (
  | { mode: "owned" }
  | { mode: "nearby"; location: Coordinates; radius: number }
)

interface Listing {
  key: string
  page: number
  hasMore: boolean
  status: "loading" | "ready" | "error"
  updatedAt?: number
}

const useListing = create<{ listing: Listing | null; resultsKey: string | null }>(() => ({
  listing: null,
  resultsKey: null,
}))
const pending = new Map<string, Promise<IEventsListResponse>>()
const listingKey = (scope: Scope) => JSON.stringify(scope)
// GPS changes require a new request, but the last results can stay visible while it runs.
const resultsKey = (scope: Scope) => JSON.stringify([
  scope.token, scope.userId, scope.revision, scope.mode, scope.mode === "nearby" ? scope.radius : null,
])

async function loadPage(scope: Scope, refresh = false) {
  const key = listingKey(scope)
  const previous = useListing.getState().listing
  const current = !refresh && previous?.key === key ? previous : null
  if (current && (current.status === "loading" || (current.status === "ready" && !current.hasMore))) return

  const page = (current?.page ?? 0) + 1
  const request: Listing = { key, page: page - 1, hasMore: false, status: "loading" }
  useListing.setState({ listing: request })

  const requestKey = JSON.stringify([key, page])
  let response = pending.get(requestKey)
  if (!response) {
    response = scope.mode === "owned"
      ? eventService.getOwnActiveEvents(scope.userId).then((rows) => ({ rows, count: rows.length }))
      : eventService.getAllEvents({ ...scope.location, radius: scope.radius, page, limit: PAGE_SIZE })
    pending.set(requestKey, response)
  }

  const isCurrent = () => useListing.getState().listing === request &&
    useAuthStore.getState().token === scope.token &&
    useEventsStore.getState().revision === scope.revision &&
    (scope.mode === "owned" || (
      isCurrentSearchLocation(scope.location) &&
      useSearchRadiusStore.getState().radius === scope.radius
    ))

  try {
    const { rows, count } = await response
    if (!isCurrent()) return

    const { events: previousEvents, setEvents, setMyEvents } = useEventsStore.getState()
    const existing = page > 1 ? previousEvents : []
    const events = new Map(existing.map((event) => [event.eventId, event]))
    for (const event of rows) events.set(event.eventId, event)
    const latest = [...events.values()]
    if (scope.mode === "owned") setMyEvents(latest)
    else setEvents(latest)
    useListing.setState({
      resultsKey: resultsKey(scope),
      listing: {
        key, page, status: "ready", updatedAt: Date.now(),
        hasMore: scope.mode === "nearby" && rows.length > 0 && page * PAGE_SIZE < count,
      },
    })
  } catch (error) {
    if (!isCurrent()) return
    if (scope.mode === "nearby") {
      useSearchRadiusStore.getState().applyLimitError(error, scope.token)
    }
    useListing.setState({ listing: { ...request, status: "error" } })
  } finally {
    if (pending.get(requestKey) === response) pending.delete(requestKey)
    if (useListing.getState().listing === request) useListing.setState({ listing: null })
  }
}

useAuthStore.subscribe(({ token }, previous) => {
  if (token !== previous.token) {
    useListing.setState({ listing: null, resultsKey: null })
    useEventsStore.getState().reset()
  }
})

export function useEventsList(enabled = true) {
  const [showMyEvents, setShowMyEvents] = useState(false)
  const token = useAuthStore((state) => state.token)
  const userId = useAuthStore((state) => state.user?.userId)
  const { revision, selectedCategory, setSelectedCategory, events, myEvents } = useEventsStore()
  const radiusFilter = useSearchRadius(enabled && !showMyEvents)
  const { location, radius, radiusReady } = radiusFilter
  const missingLocation = !showMyEvents && !hasCoordinates(location)

  const scope = useMemo<Scope | null>(() => {
    if (!token || !userId) return null
    const viewer = { token, userId, revision }
    if (showMyEvents) return { ...viewer, mode: "owned" }
    if (hasCoordinates(location) && radiusReady && radius > 0) {
      return { ...viewer, mode: "nearby", location, radius }
    }
    return null
  }, [token, userId, revision, showMyEvents, location, radiusReady, radius])
  const { listing: stored, resultsKey: storedResultsKey } = useListing()
  const listing = scope && stored?.key === listingKey(scope) ? stored : null

  useEffect(() => {
    if (!enabled || !scope) return
    if (!listing) void loadPage(scope)
    else if (listing.updatedAt && Date.now() - listing.updatedAt > REVISIT_CACHE_MS) void loadPage(scope, true)
  }, [enabled, scope, listing])

  const results = scope && storedResultsKey === resultsKey(scope)
    ? (showMyEvents ? myEvents : events)
    : EMPTY_EVENTS
  const now = useEventClock(results)
  const filteredEvents = results.filter((event) =>
    !isRadarEventExpired(event, now) &&
    (!selectedCategory || matchesEventCategory(event.category, selectedCategory)),
  )

  // Category matching preserves existing aliases, including legacy localized names.
  useEffect(() => {
    if (enabled && scope && selectedCategory && filteredEvents.length === 0 && listing?.hasMore) {
      void loadPage(scope)
    }
  }, [enabled, scope, selectedCategory, filteredEvents.length, listing])

  return {
    ...radiusFilter, showMyEvents, setShowMyEvents, missingLocation,
    radiusUnavailable: !showMyEvents && radiusReady && radius === 0,
    selectedCategory, setSelectedCategory, now,
    events: showMyEvents && hasCoordinates(location)
      ? filteredEvents.map((event) => hasCoordinates(event) ? { ...event, distance: distanceBetween(location, event) } : event)
      : filteredEvents,
    isLoading: !!scope && (!listing || listing.status === "loading") ||
      (!showMyEvents && !!token && !missingLocation && !radiusReady),
    hasMore: listing?.hasMore ?? false,
    hasError: listing?.status === "error",
    loadMore: () => { if (enabled && scope) void loadPage(scope) },
  }
}
