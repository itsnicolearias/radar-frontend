import { axiosRequestor } from "../../../lib/api/axios-client"
import type { IEventApiResponse, IEventResponse, IEventCreatePayload, IEventUpdatePayload, IEventsListResponse, EventsListQuery } from "@radar/types"

function decimal(value: string | number | null | undefined): number | null {
  if (value == null || (typeof value === "string" && !value.trim())) return null
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

export function normalizeEvent(event: IEventApiResponse): IEventResponse {
  return {
    ...event,
    latitude: decimal(event.latitude),
    longitude: decimal(event.longitude),
    price: decimal(event.price),
    distance: decimal(event.distance) ?? undefined,
  }
}

export const eventService = {
  async getAllEvents(params?: EventsListQuery, timeout?: number): Promise<IEventsListResponse> {
    const { data } = await axiosRequestor.get<{ rows: IEventApiResponse[]; count: number }>("/events", { params, timeout })
    return { rows: data.rows.map(normalizeEvent), count: data.count }
  },

  async getOwnActiveEvents(userId: string): Promise<IEventResponse[]> {
    const { data } = await axiosRequestor.get<IEventApiResponse[]>("/events", { params: { all: true } })
    return data.filter((event) => event.userId === userId).map(normalizeEvent)
  },

  async getEventById(eventId: string): Promise<IEventResponse> {
    const { data } = await axiosRequestor.get<IEventApiResponse>(`/events/${encodeURIComponent(eventId)}`)
    return normalizeEvent(data)
  },

  async createEvent(payload: IEventCreatePayload): Promise<IEventResponse> {
    const { data } = await axiosRequestor.post<IEventApiResponse>("/events", payload)
    return normalizeEvent(data)
  },

  async updateEvent(eventId: string, payload: IEventUpdatePayload): Promise<IEventResponse> {
    const { data } = await axiosRequestor.put<IEventApiResponse>(`/events/${encodeURIComponent(eventId)}`, payload)
    return normalizeEvent(data)
  },

  async deleteEvent(eventId: string): Promise<void> {
    try {
      await axiosRequestor.delete(`/events/${eventId}`)
    } catch (error) {
      throw error
    }
  },

  async markInterest(eventId: string): Promise<void> {
    try {
      await axiosRequestor.post(`/events/${eventId}/interest`)
    } catch (error) {
      throw error
    }
  },

  async unmarkInterest(eventId: string): Promise<void> {
    try {
      await axiosRequestor.delete(`/events/${eventId}/interest`)
    } catch (error) {
      throw error
    }
  },
}
