import { axiosRequestor } from "../../../lib/api/axios-client"
import type { IEventApiResponse, IRadarNearbyResponse } from "@radar/types"
import { normalizeEvent } from "./event-service"

type RadarNearbyApiResponse = Omit<IRadarNearbyResponse, "events"> & { events: IEventApiResponse[] }

export const radarService = {
  async getNearby(latitude: number, longitude: number, radius = 1000): Promise<IRadarNearbyResponse> {
    const response = await axiosRequestor.get<{ data: RadarNearbyApiResponse }>("/radar/nearby", {
      params: { latitude, longitude, radius },
    })
    const { events, ...nearby } = response.data.data
    return { ...nearby, events: events.map(normalizeEvent) }
  },
}
