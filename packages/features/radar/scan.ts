import type { IRadarUser, IRadarSignal, IEventResponse, PlaceCoordinates } from "@radar/types"
import { calculateBearing } from "../../../lib/utils/calculate-bearing"
export const filters = ["all", "people", "signals", "event", "plan"] as const
export type Filter = (typeof filters)[number]
export type Marker = {
  id: string
  distance: number
  order?: number
  angle: number
  user?: IRadarUser
  signal?: IRadarSignal
  event?: IEventResponse
}
const sectors = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"]
const rad = Math.PI / 180
export function pageSize(size: number) {
  return size < 340 ? 8 : size < 390 ? 10 : 12
}
// A signal may be the only source of its author's card on a paginated response.
export function peopleWithSenders(users: IRadarUser[], signals: Iterable<IRadarSignal>) {
  const people = new Map(users.map((u) => [u.userId, u]))
  for (const { senderId, Sender, distanceBand, sector, rank } of signals) {
    if (Sender?.userId === senderId && !people.has(senderId)) {
      people.set(senderId, { ...Sender, userId: senderId, distanceBand, sector, rank } as IRadarUser)
    }
  }
  return people
}

export function collect(
  users: IRadarUser[],
  signals: Map<string, IRadarSignal>,
  events: IEventResponse[],
  origin: PlaceCoordinates,
  range: number,
  self: string | undefined,
  filter: Filter,
  now: number,
) {
  const all = new Map<string, Marker>()
  if (filter === "all" || filter === "people" || filter === "signals") {
    const people = peopleWithSenders(users, signals.values())
    for (const u of people.values()) {
      const signal = signals.get(u.userId)
      if (u.userId === self || (filter === "signals" && !signal)) continue
      const b = u.distanceBand ?? signal?.distanceBand
      const sector = sectors.indexOf(u.sector ?? signal?.sector ?? "")
      const angle = b && b.min >= 50 && sector !== -1 ? (sector * Math.PI) / 4 : all.size * 2.399963
      const id = "user:" + u.userId
      all.set(id, {
        id,
        user: u,
        signal,
        angle,
        distance: b ? (b.min + b.max) / 2 : range,
        order: u.rank ?? signal?.rank,
      })
    }
  }
  for (const e of events) {
    if (
      (filter !== "all" && filter !== (e.eventType ?? "event")) ||
      !e.isPublic ||
      (e.publicationStatus && e.publicationStatus !== "published")
    )
      continue
    if (
      e.latitude == null ||
      e.longitude == null ||
      e.distance == null ||
      e.distance > range ||
      e.distance < 0 ||
      !Number.isFinite(e.distance)
    )
      continue
    const sessions =
      e.scheduleType === "specific" || e.scheduleType === "daily"
        ? e.schedule?.sessions
        : [{ startsAt: e.startDate, endsAt: e.endDate ?? e.startDate }]
    if (
      e.scheduleType === "unknown" ||
      !sessions?.some((s) => Date.parse(s.endsAt) > now && Date.parse(s.startsAt) <= now + 86400000)
    )
      continue
    const id = "event:" + e.eventId
    all.set(id, {
      id,
      event: e,
      distance: e.distance,
      order: e.rank,
      angle: calculateBearing(
        origin.latitude * rad,
        origin.longitude * rad,
        e.latitude * rad,
        e.longitude * rad,
      ),
    })
  }
  const ranked = [...all.values()]
  const complete = ranked.every((m) => Number.isFinite(m.order))
  return ranked.sort(
    (a, b) => (complete ? a.order! - b.order! : a.distance - b.distance) || a.id.localeCompare(b.id),
  )
}
export function place(markers: Marker[], size: number, range: number) {
  const center = size / 2,
    outer = center - 33,
    inner = 74
  const groups: { position: { x: number; y: number }; items: Marker[] }[] = []
  if (size < 215 || range <= 0) return groups
  for (const m of markers) {
    const radius = inner + (outer - inner) * Math.sqrt(Math.min(1, m.distance / range))
    let nearest = Infinity,
      target = 0,
      placed = false
    // Only rotate. Never move a marker into another distance band.
    for (let i = 0; i <= 72; i++) {
      const angle = m.angle + Math.ceil(i / 2) * (i % 2 ? 1 : -1) * 5 * rad
      const x = center + Math.sin(angle) * radius,
        y = center - Math.cos(angle) * radius
      // Leave room for the compass in the upper right on both platforms.
      if (Math.hypot(x - (size - 64), y - 52) < 80) continue
      const clear = groups.every((g, index) => {
        const gap = Math.hypot(x - g.position.x, y - g.position.y)
        if (i === 0 && gap < nearest) {
          nearest = gap
          target = index
        }
        return gap >= 60
      })
      if (clear) {
        groups.push({ position: { x, y }, items: [m] })
        placed = true
        break
      }
    }
    if (!placed) groups[target].items.push(m)
  }
  return groups
}
