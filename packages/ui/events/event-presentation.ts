import type { IEventResponse } from "@radar/types"
import { eventSourceType } from "../../features/events/event-source"

const spanish = {
  community: "Comunitario",
  official: "Oficial",
  external: "Externo",
  organizer: "Organiza",
  source: "Fuente original",
  tickets: "Ver entradas",
  price: "Precio",
  free: "Gratis",
  unknownCurrency: "moneda sin informar",
  interested: "Personas interesadas",
  confirmed: "Asistencia confirmada",
}

const english: typeof spanish = {
  community: "Community",
  official: "Official",
  external: "External",
  organizer: "Organizer",
  source: "Original source",
  tickets: "View tickets",
  price: "Price",
  free: "Free",
  unknownCurrency: "currency unavailable",
  interested: "People interested",
  confirmed: "Confirmed attendance",
}

export function safeEventUrl(value?: string | null) {
  const input = value?.trim()
  const origin = input?.match(/^https:\/\/[^/\s?#@\\]+(?=[/?#]|$)/i)?.[0]
  if (!input || !origin || /[\s\\\x00-\x1f\x7f]/.test(input)) return undefined

  try {
    const hostname = new URL(origin.toLowerCase()).hostname
    if (hostname && hostname.replace(/\.$/, '') !== 'chat.whatsapp.com') return { hostname, href: new URL(input).href }
  } catch {
    return undefined
  }
}

function formatPrice(event: IEventResponse, locale: string, labels: typeof spanish) {
  const { price } = event
  if (price == null || !Number.isFinite(price) || price < 0) return undefined
  if (price === 0) return labels.free

  const currency = event.currency?.trim().toUpperCase()
  if (currency && /^[A-Z]{3}$/.test(currency)) {
    return new Intl.NumberFormat(locale, { style: "currency", currency, currencyDisplay: "code" }).format(price)
  }
  return `${price.toLocaleString(locale, { maximumFractionDigits: 2 })} · ${labels.unknownCurrency}`
}

function formatCount(count: number | null | undefined, locale: string) {
  return typeof count === "number" && Number.isSafeInteger(count) && count >= 0 ? count.toLocaleString(locale) : undefined
}

export function eventPresentation(event: IEventResponse, locale = "es-AR") {
  const labels = locale.startsWith("en") ? english : spanish
  const sourceType = eventSourceType(event)
  const badge = sourceType === "community" || sourceType === "official" || sourceType === "external" ? labels[sourceType] : undefined
  const organizer = event.organizerName?.trim() ||
    (sourceType === "community" ? event.Organizer?.displayName?.trim() : undefined)
  const source = safeEventUrl(event.sourceUrl)
  const tickets = safeEventUrl(event.ticketUrl)
  const interestedCount = event.interestCount ?? event.interestedCount ?? event.attendeesCount ??
    (event.interestedCount === null ? undefined : event.InterestedUsers?.length)

  const verifiedLegacyImport = event.imageAuthorized == null && event.publicationStatus === "published" &&
    (sourceType === "official" || sourceType === "external") &&
    Number.isFinite(Date.parse(event.lastVerifiedAt ?? ""))
  const imageAuthorized = event.imageAuthorized === true || verifiedLegacyImport

  return {
    badge,
    imageUrl: imageAuthorized ? safeEventUrl(event.imageUrl)?.href : undefined,
    fields: [
      { key: "organizer", label: labels.organizer, value: organizer },
      { key: "source", label: labels.source, value: event.sourceName?.trim() || source?.hostname, href: source?.href },
      { key: "price", label: labels.price, value: formatPrice(event, locale, labels) },
      { key: "interested", label: labels.interested, value: formatCount(interestedCount, locale) },
      { key: "confirmed", label: labels.confirmed, value: formatCount(event.confirmedAttendeesCount, locale) },
      { key: "tickets", label: labels.tickets, value: tickets ? labels.tickets : undefined, href: tickets?.href },
    ].flatMap(({ key, label, value, href }) => value ? [{ key, label, value, href }] : []),
  }
}
