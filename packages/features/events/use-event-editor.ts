import { invalidateEvents } from "./use-events-list"
import { groupInvitation } from "../../api/validations"
import { useRef, useState } from "react"
import { eventSchema, eventService, eventUpdateSchema, placeErrorStatus, type EventCoverFile } from "@radar/api"
import type { EventWriteFields, IEventResponse } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { canEditOwnEvent } from "./event-source"
import { eventTimezone, formatEventDate, parseEventDate } from "./event-dates"
import { useEventLocation } from "./use-event-location"
import { useEventsStore } from "./use-events-store"

function initialFields(event?: IEventResponse) {
  const timezone = eventTimezone(event?.timezone)
  return {
    title: event?.title ?? "",
    description: event?.description ?? "",
    category: event?.category ?? "",
    startDate: event?.startDate ? formatEventDate(new Date(event.startDate), timezone) : "",
    endDate: event?.endDate ? formatEventDate(new Date(event.endDate), timezone) : "",
    isPublic: event?.isPublic ?? true,
    maxAttendees: String(event?.maxAttendees ?? (event ? "" : 50)),
    price: String(event?.price ?? (event ? "" : 0)),
  }
}

export function useEventEditor(
  event: IEventResponse | undefined,
  onSaved: () => void,
  plan = event?.eventType === "plan",
) {
  const saveOwnedEvent = useEventsStore((state) => state.saveOwnedEvent)
  const location = useEventLocation(event)
  const [initial] = useState(() => ({
    ...initialFields(event),
    ...(!event && plan ? { maxAttendees: "2" } : {}),
    imageUrl: event?.imageUrl ?? "",
    zone: event?.zone ?? "",
    whatsappGroupUrl: "",
    removeGroup: false,
  }))
  const [values, setFields] = useState(initial)
  const [editedDates, setEditedDates] = useState({ startDate: false, endDate: false })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const inFlight = useRef(false)
  const [saving, setSaving] = useState(false)
  const [cover, setCover] = useState<EventCoverFile>()
  const timezone = eventTimezone(
    location.confirmed?.timezone ?? (location.changed ? undefined : event?.timezone),
  )
  const originalDate = (field: "startDate" | "endDate") => {
    const original = event?.[field]
    return original ? formatEventDate(new Date(original), timezone) : ""
  }
  const fields = {
    ...values,
    startDate: !event || editedDates.startDate ? values.startDate : originalDate("startDate"),
    endDate: !event || editedDates.endDate ? values.endDate : originalDate("endDate"),
  }

  function change<K extends keyof typeof fields>(field: K, value: (typeof fields)[K]) {
    if (field === "startDate" || field === "endDate") {
      setEditedDates((previous) => ({ ...previous, [field]: true }))
    }
    setFields((previous) => ({ ...previous, [field]: value }))
    setErrors((previous) => ({ ...previous, [field]: "", save: "" }))
  }

  function changed(field: keyof typeof fields) {
    return !event || fields[field] !== initial[field]
  }

  function buildPayload() {
    const payload: Partial<EventWriteFields> = {}
    if (!event) payload.eventType = plan ? "plan" : "event"
    if (!cover && changed("imageUrl") && (event || fields.imageUrl.trim()))
      payload.imageUrl = fields.imageUrl.trim() || null
    if (changed("zone") && (event || fields.zone.trim())) payload.zone = fields.zone.trim() || null
    if (plan) {
      if (fields.removeGroup) payload.whatsappGroupUrl = null
      else if (fields.whatsappGroupUrl.trim()) payload.whatsappGroupUrl = fields.whatsappGroupUrl.trim()
    }
    if (changed("title")) payload.title = fields.title
    if (changed("description")) payload.description = fields.description
    if (changed("category") && (event || fields.category.trim())) payload.category = fields.category
    if (changed("isPublic")) payload.isPublic = fields.isPublic
    if (changed("maxAttendees") && (event || fields.maxAttendees.trim())) {
      payload.maxAttendees = fields.maxAttendees.trim() ? Number(fields.maxAttendees) : NaN
    }
    if (changed("price") && (event || fields.price.trim())) {
      payload.price = fields.price.trim() ? Number(fields.price.replace(",", ".")) : NaN
    }

    for (const field of ["startDate", "endDate"] as const) {
      if (!event || (editedDates[field] && fields[field] !== originalDate(field))) {
        payload[field] = parseEventDate(fields[field], timezone)?.toISOString() ?? ""
      }
    }
    if (!event || location.changed || location.venueName.trim() !== (event.venueName ?? "")) {
      payload.venueName = location.venueName.trim() || null
    }
    return { ...payload, ...(!event || location.changed ? location.locationPayload() : undefined) }
  }

  function selectCover(file?: EventCoverFile) {
    const invalid = file && (!["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      (file.size ?? 0) > 5 * 1024 * 1024)
    setCover(invalid ? undefined : file)
    setErrors((previous) => ({ ...previous, cover: invalid ? "invalidCover" : "" }))
  }

  async function save() {
    if (inFlight.current || location.busy || errors.cover) return
    if (event && !canEditOwnEvent(event, useAuthStore.getState().user?.userId)) {
      setErrors({ save: "saveFailed" })
      return
    }

    if ((!event || location.changed) && !location.canWriteLocation()) {
      setErrors({ save: "placeRateLimited" })
      return
    }
    const payload = buildPayload()
    const submission = event
      ? { mode: "edit" as const, result: eventUpdateSchema.safeParse(payload) }
      : { mode: "create" as const, result: eventSchema.safeParse(payload) }
    const nextErrors: Record<string, string> = {}
    if (plan) {
      const capacity = Number(fields.maxAttendees)
      if (!Number.isInteger(capacity) || capacity < 2) nextErrors.maxAttendees = "planCapacity"
      else if (capacity < (event?.participantCount ?? 0)) nextErrors.maxAttendees = "CAPACITY_BELOW_CONFIRMED"
      if (payload.whatsappGroupUrl && !groupInvitation.safeParse(payload.whatsappGroupUrl).success)
        nextErrors.whatsappGroupUrl = "invalidGroup"
    }
    if ((!event || location.changed) && !location.confirmed) nextErrors.location = "unconfirmedLocation"

    if (event && (payload.startDate !== undefined || payload.endDate !== undefined)) {
      const startDate = Date.parse(payload.startDate ?? event.startDate)
      const endDate = Date.parse(payload.endDate ?? event.endDate ?? "")
      if (!Number.isFinite(startDate)) nextErrors.startDate = "invalidDate"
      if (!Number.isFinite(endDate)) nextErrors.endDate = "invalidDate"
      else if (endDate <= startDate) nextErrors.endDate = "invalidEndDate"
    }

    if (!submission.result.success) {
      for (const issue of submission.result.error.issues) {
        const field = String(issue.path[0])
        const key = field === "latitude" || field === "longitude" ? "location" : field
        nextErrors[key] ??= issue.message
      }
      setErrors(nextErrors)
      return
    }

    if (Object.keys(nextErrors).length) {
      setErrors(nextErrors)
      return
    }
    if (submission.mode === "edit" && !Object.keys(payload).length && !cover) {
      onSaved()
      return
    }

    const token = useAuthStore.getState().token
    inFlight.current = true
    setSaving(true)
    setErrors({})
    try {
      const saved =
        submission.mode === "edit" && event
          ? await eventService.updateEvent(event.eventId, submission.result.data, cover)
          : submission.mode === "create"
          ? await eventService.createEvent(submission.result.data, cover)
          : undefined
      if (saved && token === useAuthStore.getState().token) {
        saveOwnedEvent(saved)
        onSaved()
      }
    } catch (error) {
      const status = placeErrorStatus(error)
      const code = (error as { response?: { data?: { code?: string } } }).response?.data?.code
      if (status === 409) {
        invalidateEvents()
        if (code) {
          setErrors({
            save: ["PLAN_FULL", "PLAN_CLOSED", "ACTIVE_PLAN_LIMIT", "CAPACITY_BELOW_CONFIRMED"].includes(code)
              ? code
              : "saveFailed",
          })
          return
        }
      }
      if (status === 403) {
        setErrors({ save: "forbidden" })
        return
      }
      if ((!event || location.changed) && (status === 409 || status === 404) && location.recoverPlace(status))
        return
      if (status === 429) location.registerRateLimit(error)
      setErrors(status === 413 && cover
        ? { cover: "invalidCover" }
        : { save: status === 429 ? "placeRateLimited" : "saveFailed" })
    } finally {
      inFlight.current = false
      setSaving(false)
    }
  }

  return { fields, change, location, timezone, errors, saving, save, cover, selectCover }
}
