import { axiosRequestor } from "../../../lib/api/axios-client"
import type { IEventApiResponse, IRadarNearbyResponse } from "@radar/types"
import { normalizeEvent } from "./event-service"

type RadarNearbyApiResponse = Omit<IRadarNearbyResponse, "events"> & { events: IEventApiResponse[] }

const pendingNearby = new Map<string, Promise<IRadarNearbyResponse>>()

export const radarService = {
  getNearby(latitude: number, longitude: number, radius = 1000, session?: string | null, revision = 0, visibilityRevision = 0): Promise<IRadarNearbyResponse> {
    const key = JSON.stringify([session, revision, visibilityRevision, latitude, longitude, radius])
    const pending = pendingNearby.get(key)
    if (pending) return pending

    const request = axiosRequestor.get<{ data: RadarNearbyApiResponse }>("/radar/nearby", {
      params: { latitude, longitude, radius },
    }).then(({ data }) => {
      const { events, ...nearby } = data.data
      return { ...nearby, events: events.map(normalizeEvent) }
    }).finally(() => pendingNearby.delete(key))
    pendingNearby.set(key, request)
    return request
  },
}
