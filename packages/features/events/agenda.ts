import type { IEventResponse } from "@radar/types"
import { APP_ORIGIN } from "@radar/config"
import { eventTimezone, formatEventDate } from "./event-dates"

export const cityZone = "America/Argentina/Buenos_Aires"
export const dateRange = (choice: string, now = new Date()) => {
  const today = new Date(formatEventDate(now, cityZone).slice(0, 10) + "T00:00:00Z")
  const day = (offset: number) => new Date(+today + offset * 86400000).toISOString().slice(0, 10)
  if (choice === "weekend") {
    const start = today.getUTCDay() === 0 ? 0 : 6 - today.getUTCDay()
    return { from: day(start), to: day(start + (today.getUTCDay() === 0 ? 0 : 1)) }
  }
  return { day: choice === "today" ? day(0) : choice === "tomorrow" ? day(1) : choice || undefined }
}
export function published(e: IEventResponse) {
  return e.isPublic === true && (!e.publicationStatus || e.publicationStatus === "published")
}
export function sessions(e: IEventResponse) {
  return [...(e.schedule?.sessions ?? [])].sort((a, b) => Date.parse(a.startsAt) - Date.parse(b.startsAt))
}
export function ended(e: IEventResponse, now = Date.now()) {
  const last = sessions(e).at(-1)?.endsAt ?? e.endDate
  if (last) return Date.parse(last) <= now
  const until = e.schedule?.endDay
  return until
    ? until < formatEventDate(new Date(now), eventTimezone(e.timezone) ?? cityZone).slice(0, 10)
    : e.eventType === "plan"
}
export function when(e: IEventResponse, locale: string, now = Date.now()) {
  const en = locale.startsWith("en"),
    timeZone = eventTimezone(e.timezone) ?? cityZone
  const list = sessions(e)
  const next =
    list.find(
      (s) => Date.parse(s.startsAt) === Date.parse(e.nextSession ?? "") && Date.parse(s.endsAt) > now,
    ) ??
    list.find((s) => Date.parse(s.endsAt) > now) ??
    list.at(-1)
  const date = Date.parse(next?.startsAt ?? e.startDate)
  const end = Date.parse(next?.endsAt ?? e.endDate ?? "")
  const tbc = en ? "Time to be confirmed" : "Horario a confirmar"
  if (e.scheduleType === "unknown" || !Number.isFinite(date))
    return [e.schedule?.startDay, tbc].filter(Boolean).join(" · ")
  const fmt = (time: number, day: boolean) =>
    new Intl.DateTimeFormat(locale, {
      timeZone,
      ...(day ? ({ weekday: "short", day: "numeric", month: "short" } as const) : {}),
      hour: "2-digit",
      minute: "2-digit",
    }).format(time)
  return (
    fmt(date, true) +
    (Number.isFinite(end)
      ? " – " +
        fmt(
          end,
          formatEventDate(new Date(end), timeZone).slice(0, 10) !==
            formatEventDate(new Date(date), timeZone).slice(0, 10),
        )
      : "")
  )
}
export function publicShare(e: IEventResponse, locale: string) {
  if (!published(e) || !/^[-\w]+$/.test(e.eventId)) return
  const title = e.title
  const text = [when(e, locale), e.venueName || e.location, e.city].filter(Boolean).join(" · ")
  if (/chat\.whatsapp\.com/i.test(title + text)) return
  return {
    title,
    text,
    url: APP_ORIGIN + "/" + (locale.startsWith("en") ? "en" : "es") + "/events/" + e.eventId,
  }
}
export function destination(value: unknown) {
  return typeof value === "string" &&
    /^\/(?:events(?:\/(?:create(?:\?type=plan)?|[\w-]+))?|profile|chats|radar)$/.test(value)
    ? value
    : "/radar"
}
export function failure(error: unknown, en: boolean) {
  const { status, data } =
    (error as { response?: { status: number; data?: { code?: string } } })?.response ?? {}
  const errors: Record<string, string> = {
    PLAN_FULL: en ? "Full" : "Completo",
    PLAN_CLOSED: en ? "Plan closed" : "El plan ya cerró",
    CAPACITY_BELOW_CONFIRMED: en
      ? "Capacity below confirmed participants"
      : "Hay más participantes que lugares.",
    ACTIVE_PLAN_LIMIT: en ? "You already have an active plan." : "Ya tenés un plan activo.",
    EMAIL_NOT_VERIFIED: en ? "Verify your email in Profile." : "Verificá tu correo en Perfil.",
  }
  return (
    errors[data?.code ?? ""] ??
    (status === 403
      ? en
        ? "Access denied. Check email verification in Profile."
        : "Acceso denegado. Revisá la verificación en Perfil."
      : status === 429
      ? en
        ? "Try again later"
        : "Probá más tarde"
      : en
      ? "Could not complete. Try again."
      : "No se pudo completar. Volvé a intentar.")
  )
}
