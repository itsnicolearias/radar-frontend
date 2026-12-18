import type { Proximity } from "@radar/types"

export function proximityLabel(person: Proximity | undefined, en: boolean) {
  const band = person?.distanceBand
  if (!band || !Number.isFinite(band.min) || !Number.isFinite(band.max) || band.max - band.min < 50)
    return en ? "Nearby" : "Cerca"
  const { min, max } = band
  return min >= 1000 ? min / 1000 + "–" + max / 1000 + " km" : min + "–" + max + " m"
}
// Discard precise locations sent by pre-migration APIs before populating any store.
export function sanitizeLocation(value: unknown) {
  if (!value || typeof value !== "object") return
  const row = value as Record<string, unknown>
  delete row.whatsappGroupUrl
  if (!row.eventId && ("userId" in row || "senderId" in row || "signalId" in row)) {
    const meters = row.distance
    if (typeof meters === "number" && Number.isFinite(meters) && meters >= 0 && !row.distanceBand) {
      const min = Math.floor(meters / 50) * 50
      row.distanceBand = { min, max: min + 50 }
    }
    for (const key of [
      "distance",
      "lastLatitude",
      "lastLongitude",
      "latitude",
      "longitude",
      "coordinates",
      "bearing",
    ])
      delete row[key]
    const band = row.distanceBand as Proximity["distanceBand"]
    if (
      !band ||
      !Number.isFinite(band.min) ||
      !Number.isFinite(band.max) ||
      band.min < 0 ||
      band.max - band.min < 50
    )
      delete row.distanceBand
    if (!row.distanceBand || !band || band.min < 50) delete row.sector
  }
  for (const child of Object.values(row)) sanitizeLocation(child)
}
