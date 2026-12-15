import { axiosRequestor } from "../../../lib/api/axios-client"
import type { IEventApiResponse, IRadarNearbyResponse } from "@radar/types"
import { normalizeEvent } from "./event-service"

type RadarNearbyApiResponse = Omit<IRadarNearbyResponse, "events"> & { events: IEventApiResponse[] }

const pendingNearby = new Map<string, Promise<IRadarNearbyResponse>>()

export const radarService = {
  getNearby(
    latitude: number,
    longitude: number,
    radius = 1000,
    session?: string | null,
    revision = 0,
    visibilityRevision = 0,
  ): Promise<IRadarNearbyResponse> {
    const key = JSON.stringify([session, revision, visibilityRevision, latitude, longitude, radius])
    const pending = pendingNearby.get(key)
    if (pending) return pending

    const request = (async () => {
      const result: IRadarNearbyResponse = { users: [], events: [], signals: [] }
      const cursors = new Set<string>()
      let cursor: string | undefined
      do {
        const response = await axiosRequestor.get<{ data: RadarNearbyApiResponse }>("/radar/nearby", {
          params: { latitude, longitude, radius, cursor },
          headers: { "Cache-Control": "no-store" },
        })
        const page: RadarNearbyApiResponse = response.data.data
        result.users.push(...page.users)
        result.events.push(...page.events.map(normalizeEvent))
        result.signals.push(...page.signals)
        cursor = page.nextCursor ?? undefined
        result.hasMore =
          page.hasMore ??
          (page.total !== undefined
            ? page.total > result.users.length + result.events.length
            : page.nextCursor === undefined &&
              [page.events, page.users, page.signals].some((list) => list.length >= 50))
        if (!cursor) break
        if (cursors.has(cursor)) {
          result.hasMore = true
          break
        }
        cursors.add(cursor)
      } while (cursor)
      return result
    })().finally(() => pendingNearby.delete(key))
    pendingNearby.set(key, request)
    return request
  },
}
