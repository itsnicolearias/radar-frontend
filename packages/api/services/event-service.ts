import { axiosRequestor } from "../../../lib/api/axios-client"
import { groupInvitation } from "../validations"
import type {
  Participation,
  IEventApiResponse,
  IEventResponse,
  IEventCreatePayload,
  IEventUpdatePayload,
  IEventsListResponse,
  EventsListQuery,
} from "@radar/types"

function decimal(value: string | number | null | undefined): number | null {
  if (value == null || (typeof value === "string" && !value.trim())) return null
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

export function normalizeEvent(event: IEventApiResponse): IEventResponse {
  const { whatsappGroupUrl, participants, ...activity } = event as IEventApiResponse & {
    whatsappGroupUrl?: unknown
    participants?: unknown
  }
  return {
    ...activity,
    eventType: event.eventType ?? "event",
    latitude: decimal(event.latitude),
    longitude: decimal(event.longitude),
    price: decimal(event.price),
    distance: decimal(event.distance) ?? undefined,
  }
}

const path = (id: string) => "/events/" + encodeURIComponent(id)

export type EventCoverFile = File | { uri: string; name: string; type: string; size?: number }

function eventForm(payload: IEventCreatePayload | IEventUpdatePayload, cover: EventCoverFile) {
  const form = new FormData()
  form.append("event", JSON.stringify(payload))
  if ("uri" in cover) form.append("image", cover as unknown as Blob)
  else form.append("image", cover)
  return form
}

export const eventService = {
  async participation(id: string, join: boolean) {
    const { data } = await axiosRequestor.request<Participation>({
      url: path(id) + "/join",
      method: join ? "POST" : "DELETE",
    })
    const { participantCount, spotsLeft, availability, myParticipation, hasWhatsAppGroup } = data
    return { participantCount, spotsLeft, availability, myParticipation, hasWhatsAppGroup }
  },
  async cancel(id: string) {
    await axiosRequestor.post(path(id) + "/cancel")
  },
  async report(id: string, reason: string) {
    await axiosRequestor.post(path(id) + "/report", { reason })
  },
  async participants(id: string) {
    type Member = { displayName: string; photoUrl?: string }
    const { data } = await axiosRequestor.get<Member[] | { rows: Member[] }>(path(id) + "/participants")
    return (Array.isArray(data) ? data : data.rows).map(({ displayName, photoUrl }) => ({
      displayName,
      photoUrl,
    }))
  },
  async openGroup(id: string, open: (url: string) => void | Promise<unknown>) {
    const { data } = await axiosRequestor.get<{ url: string }>(path(id) + "/whatsapp", {
      headers: { "Cache-Control": "no-store" },
    })
    const url = groupInvitation.safeParse(data.url)
    if (!url.success) throw new Error("Invalid invitation")
    await open(url.data)
  },
  async getAllEvents(params?: EventsListQuery, timeout?: number): Promise<IEventsListResponse> {
    const { data } = await axiosRequestor.get<{ rows: IEventApiResponse[]; count: number }>("/events", {
      params,
      timeout,
    })
    return { rows: data.rows.map(normalizeEvent), count: data.count }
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
