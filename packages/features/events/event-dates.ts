export function eventTimezone(timezone?: string | null): string | undefined {
  if (!timezone) return
  try {
    return new Intl.DateTimeFormat("en", { timeZone: timezone }).resolvedOptions().timeZone
  } catch {
    return
  }
}

export function formatEventDate(date: Date, timezone?: string): string {
  if (!Number.isFinite(date.getTime())) return ""
  const pad = (value: number) => String(value).padStart(2, "0")
  if (!timezone) {
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
  }

  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit",
    minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date)
  const part = (name: Intl.DateTimeFormatPartTypes) => parts.find(({ type }) => type === name)?.value
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}`
}

export function parseEventDate(value: string, timezone?: string): Date | undefined {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return

  if (!timezone) {
    const date = new Date(value)
    return formatEventDate(date) === value ? date : undefined
  }

  const expected = Date.parse(`${value}Z`)
  if (!Number.isFinite(expected)) return
  // Sample both sides of a possible DST transition. Only accept an instant that
  // round-trips to the selected wall time and consistently use the earlier overlap.
  const offsets = new Set([-1, 0, 1].map((day) => {
    const sample = expected + day * 86_400_000
    return Date.parse(`${formatEventDate(new Date(sample), timezone)}Z`) - sample
  }))
  return [...offsets]
    .map((offset) => new Date(expected - offset))
    .filter((date) => formatEventDate(date, timezone) === value)
    .sort((a, b) => a.getTime() - b.getTime())[0]
}
