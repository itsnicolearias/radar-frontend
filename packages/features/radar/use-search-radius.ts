import { useEffect } from "react"
import { isAxiosError } from "axios"
import { create } from "zustand"
import { eventService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { hasCoordinates, type Coordinates } from "../events/event-location"
import { useRadarStore } from "./use-radar-store"

const DEFAULT_RADIUS = 10_000
const MAX_RADIUS = 50_000
const PLAN_CHECK_TIMEOUT_MS = 5_000
const RADIUS_OPTIONS = [2_000, 5_000, 10_000, 20_000, 30_000, 50_000]

interface SearchRadiusState {
  radius: number
  limit: number
  session: string | null
  checking: boolean
  setRadius: (meters: number) => void
  checkLimit: (session: string, location: Coordinates) => Promise<void>
  applyLimitError: (error: unknown, session: string | null) => void
}

function radiusFromError(error: unknown) {
  if (!isAxiosError<{ message?: string }>(error) || error.response?.status !== 403) return
  // BE-02 reports the effective limit in its 403 response. There is no plan lookup endpoint.
  const message = error.response.data?.message
  if (typeof message !== "string") return
  const match = /^Search radius exceeds the plan limit of (\d+(?:\.\d+)?) meters$/.exec(message)
  return match ? Math.min(MAX_RADIUS, Number(match[1])) : undefined
}

export const useSearchRadiusStore = create<SearchRadiusState>((set, get) => ({
  radius: DEFAULT_RADIUS,
  limit: DEFAULT_RADIUS,
  session: null,
  checking: false,
  setRadius: (radius) => {
    if (radius > 0 && radius <= get().limit) set({ radius })
  },
  checkLimit: async (session, location) => {
    if (get().session === session) return
    set({ session, checking: true })

    let limit = MAX_RADIUS
    try {
      await eventService.getAllEvents({ ...location, radius: MAX_RADIUS, page: 1, limit: 1 }, PLAN_CHECK_TIMEOUT_MS)
    } catch (error) {
      limit = radiusFromError(error) ?? DEFAULT_RADIUS
    }

    if (useAuthStore.getState().token === session && get().session === session) {
      set(({ radius }) => ({ limit, radius: Math.min(radius, limit), checking: false }))
    }
  },
  applyLimitError: (error, session) => {
    const limit = radiusFromError(error)
    if (limit !== undefined && session === get().session && session === useAuthStore.getState().token) {
      set(({ radius }) => ({ limit, radius: Math.min(radius, limit) }))
    }
  },
}))

useAuthStore.subscribe(({ token }, previous) => {
  if (token !== previous.token) {
    useSearchRadiusStore.setState({ session: null, checking: false, limit: DEFAULT_RADIUS, radius: DEFAULT_RADIUS })
  }
})

export function useSearchRadius(enabled = true) {
  const token = useAuthStore((state) => state.token)
  const location = useRadarStore((state) => state.currentLocation)
  const { radius, limit, session, checking, setRadius, checkLimit } = useSearchRadiusStore()

  useEffect(() => {
    if (enabled && token && hasCoordinates(location)) void checkLimit(token, location)
  }, [enabled, token, location, checkLimit])

  const options = RADIUS_OPTIONS.filter((meters) => meters <= limit)
  if (limit > 0 && !options.includes(limit)) options.push(limit)

  return { radius, radiusOptions: options, setRadius, radiusReady: !token || (token === session && !checking) }
}
