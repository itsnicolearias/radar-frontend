import type { IEventResponse } from "@radar/types"

export function radarEventEnd(event: IEventResponse): number {
  if (event.scheduleType === "specific" || event.scheduleType === "daily") {
    const ends = event.schedule?.sessions?.map((s) => Date.parse(s.endsAt)) ?? []
    if (ends.length) return Math.max(...ends)
  }
  return event.endDate ? Date.parse(event.endDate) : Date.parse(event.startDate)
}

export function isRadarEventExpired(event: IEventResponse, now: number): boolean {
  const end = radarEventEnd(event)
  return !Number.isFinite(end) || end <= now
}

export function isRadarEventInProgress(event: IEventResponse, now: number): boolean {
  return Date.parse(event.startDate) <= now && radarEventEnd(event) > now
}
