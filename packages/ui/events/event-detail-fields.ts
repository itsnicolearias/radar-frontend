import type { IEventResponse } from "@radar/types"
import { eventTimezone } from "../../features/events/event-dates"
import { eventCategoryOptions, matchesEventCategory } from "../../features/events/event-editor-messages"

export const eventDetailLabels = {
  location: "Dirección:",
  date: "Inicio:",
  endDate: "Finalización:",
  category: "Categoría:",
  distance: "Distancia:",
  missing: "Sin informar",
  inProgress: "En curso",
  close: "Cerrar",
  readMore: "Leer más",
  readLess: "Leer menos",
  dateLocale: "es-AR",
}

export function eventDescriptionPreview(description: string) {
  const compact = description.replace(/\s+/g, " ")
  const prefix = compact.match(/^.{300}/u)?.[0]
  if (!prefix || prefix.length === compact.length) return undefined

  const endsAtWordBoundary = prefix.endsWith(" ") || compact[prefix.length] === " "
  const excerpt = endsAtWordBoundary ? prefix.trimEnd() : prefix.replace(/ \S*$/, "")
  return `${excerpt}…`
}

export function formatEventDate(value: string | null, locale: string, timezone?: string | null) {
  const date = value ? Date.parse(value) : NaN
  if (!Number.isFinite(date)) return undefined

  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: eventTimezone(timezone),
  }).format(date)
}

export function formatEventDistance(distance: number | undefined, locale: string) {
  if (distance == null || !Number.isFinite(distance) || distance < 0) return undefined
  return distance < 1000
    ? `${Math.round(distance)} m`
    : `${(distance / 1000).toLocaleString(locale, { maximumFractionDigits: 1 })} km`
}

export function eventDetailFields(event: IEventResponse, labels: typeof eventDetailLabels) {
  const formatDate = (value: string | null) => formatEventDate(value, labels.dateLocale, event.timezone) ?? labels.missing
  const formattedDistance = formatEventDistance(event.distance, labels.dateLocale) ?? labels.missing
  const category = eventCategoryOptions(labels.dateLocale)
    .find(({ value }) => matchesEventCategory(event.category, value))?.label ?? event.category

  return [
    { key: "location", label: labels.location, value: event.location || labels.missing },
    { key: "distance", label: labels.distance, value: formattedDistance },
    { key: "category", label: labels.category, value: category || labels.missing },
    { key: "startDate", label: labels.date, value: formatDate(event.startDate) },
    { key: "endDate", label: labels.endDate, value: formatDate(event.endDate) },
  ]
}
