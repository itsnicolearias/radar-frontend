import type { IEventResponse } from "@radar/types"

export function radarEventEnd(event: IEventResponse): number {
  return event.endDate ? Date.parse(event.endDate) : Date.parse(event.startDate)
}

export function isRadarEventExpired(event: IEventResponse, now: number): boolean {
  return radarEventEnd(event) <= now
}

export function isRadarEventInProgress(event: IEventResponse, now: number): boolean {
  return Date.parse(event.startDate) <= now && radarEventEnd(event) > now
}
