import type { IEventResponse } from "@radar/types"
import { calculateBearing } from "../../../lib/utils/calculate-bearing"
import { hasCoordinates, type Coordinates } from "../events/event-location"

type Point = { x: number; y: number }

export const EVENT_MARKER_SIZE = 44
const OUTER_RING_RADIUS = 0.425
const MAX_ANGLE_OFFSET = Math.PI / 15
const MAX_RADIAL_OFFSET = 0.07
const CLEARANCE = EVENT_MARKER_SIZE + 2
const OFFSETS = [0, 0.5, -0.5, 1, -1]

function getPoint(bearing: number, distance: number, size: number): Point {
  return {
    x: size / 2 + Math.sin(bearing) * distance,
    y: size / 2 - Math.cos(bearing) * distance,
  }
}

export function projectRadarEvents(
  events: IEventResponse[],
  origin: Coordinates | null,
  range: number,
  size: number,
): { event: IEventResponse; position: Point }[] {
  if (!hasCoordinates(origin) || !Number.isFinite(range) || !Number.isFinite(size) || range <= 0 || size <= 0) return []

  const ringRadius = size * OUTER_RING_RADIUS
  const seen = new Set<string>()

  const markers = [...events]
    .sort((a, b) => a.eventId < b.eventId ? -1 : a.eventId === b.eventId ? 0 : 1)
    .flatMap((event) => {
      const { distance } = event
      if (seen.has(event.eventId) || !hasCoordinates(event) || distance == null ||
          !Number.isFinite(distance) || distance < 0 || distance > range) return []

      seen.add(event.eventId)
      const toRadians = Math.PI / 180
      const bearing = calculateBearing(
        origin.latitude * toRadians,
        origin.longitude * toRadians,
        event.latitude * toRadians,
        event.longitude * toRadians,
      )
      const radialDistance = distance / range * ringRadius
      const anchor = getPoint(bearing, radialDistance, size)
      return [{ event, anchor, bearing, radialDistance, position: anchor }]
    })

  // A second pass lets both sides of a collision share the displacement.
  for (let pass = 0; pass < 2; pass++) {
    markers.forEach((marker) => {
      const { anchor, bearing, radialDistance } = marker
      const clearance = (position: Point) => markers.reduce((nearest, other) => {
        if (other === marker) return nearest
        return Math.min(nearest, Math.hypot(position.x - other.position.x, position.y - other.position.y))
      }, CLEARANCE)

      let bestClearance = clearance(anchor)
      let bestDisplacement = 0
      marker.position = anchor
      if (bestClearance === CLEARANCE) return

      // Near the origin the bearing has little effect on the plotted position.
      const angleLimit = Math.max(MAX_ANGLE_OFFSET, Math.PI * (1 - radialDistance / (size * 0.05)))
      for (const angleOffset of OFFSETS) {
        for (const radialOffset of OFFSETS) {
          const candidate = getPoint(
            bearing + angleOffset * angleLimit,
            Math.max(0, Math.min(ringRadius, radialDistance + radialOffset * size * MAX_RADIAL_OFFSET)),
            size,
          )
          const candidateClearance = clearance(candidate)
          const displacement = Math.hypot(candidate.x - anchor.x, candidate.y - anchor.y)
          if (candidateClearance > bestClearance ||
              (candidateClearance === bestClearance && displacement < bestDisplacement)) {
            marker.position = candidate
            bestClearance = candidateClearance
            bestDisplacement = displacement
          }
        }
      }
    })
  }

  return markers.map(({ event, position }) => ({ event, position }))
}
