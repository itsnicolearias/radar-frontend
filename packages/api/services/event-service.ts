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

export type EventCoverFile = File | { uri: string; name: string; type: string; size?: number }

function eventForm(payload: IEventCreatePayload | IEventUpdatePayload, cover: EventCoverFile) {
  const form = new FormData()
  form.append("event", JSON.stringify(payload))
  if ("uri" in cover) form.append("image", cover as unknown as Blob)
  else form.append("image", cover)
  return form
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

  async createEvent(payload: IEventCreatePayload, cover?: EventCoverFile): Promise<IEventResponse> {
    const { data } = cover
      ? await axiosRequestor.postForm<IEventApiResponse>("/events", eventForm(payload, cover))
      : await axiosRequestor.post<IEventApiResponse>("/events", payload)
    return normalizeEvent(data)
  },

  async updateEvent(eventId: string, payload: IEventUpdatePayload, cover?: EventCoverFile): Promise<IEventResponse> {
    const url = `/events/${encodeURIComponent(eventId)}`
    const { data } = cover
      ? await axiosRequestor.putForm<IEventApiResponse>(url, eventForm(payload, cover))
      : await axiosRequestor.put<IEventApiResponse>(url, payload)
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
