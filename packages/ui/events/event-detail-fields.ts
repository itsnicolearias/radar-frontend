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
  dateLocale: "es-AR",
}

export function eventDetailFields(event: IEventResponse, labels: typeof eventDetailLabels) {
  const dateFormat = new Intl.DateTimeFormat(labels.dateLocale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: eventTimezone(event.timezone),
  })
  const formatDate = (value: string | null) => {
    const date = value ? Date.parse(value) : NaN
    return Number.isFinite(date) ? dateFormat.format(date) : labels.missing
  }

  const { distance } = event
  const formattedDistance = distance == null
    ? labels.missing
    : distance < 1000
      ? `${Math.round(distance)} m`
      : `${(distance / 1000).toLocaleString(labels.dateLocale, { maximumFractionDigits: 1 })} km`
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
