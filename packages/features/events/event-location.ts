export interface Coordinates {
  latitude: number
  longitude: number
}

export function hasCoordinates(value: { latitude?: number | null; longitude?: number | null } | null | undefined): value is Coordinates {
  return typeof value?.latitude === "number" && Math.abs(value.latitude) <= 90
    && typeof value.longitude === "number" && Math.abs(value.longitude) <= 180
}

export function parseCoordinates(latitude: unknown, longitude: unknown): Coordinates | null {
  const parse = (value: unknown) => typeof value === "number" || (typeof value === "string" && value.trim())
    ? Number(value)
    : NaN
  const coordinates = { latitude: parse(latitude), longitude: parse(longitude) }
  return hasCoordinates(coordinates) ? coordinates : null
}

export function distanceBetween(origin: Coordinates, destination: Coordinates): number {
  const radians = Math.PI / 180
  const latitude = (destination.latitude - origin.latitude) * radians
  const longitude = (destination.longitude - origin.longitude) * radians
  const haversine = Math.sin(latitude / 2) ** 2 +
    Math.cos(origin.latitude * radians) * Math.cos(destination.latitude * radians) *
    Math.sin(longitude / 2) ** 2
  return 2 * 6_371_000 * Math.asin(Math.sqrt(Math.min(1, haversine)))
}

export const EVENT_MAP_TILE_SIZE = 256
export const EVENT_MAP_COPYRIGHT = "https://www.openstreetmap.org/copyright"

export function eventMapTiles({ latitude, longitude }: Coordinates) {
  const zoom = 15
  const scale = 2 ** zoom
  const radians = Math.max(-85.0511, Math.min(85.0511, latitude)) * Math.PI / 180
  const x = (longitude + 180) / 360 * scale
  const y = (1 - Math.asinh(Math.tan(radians)) / Math.PI) / 2 * scale
  const tileX = Math.floor(x)
  const tileY = Math.floor(y)

  return [-1, 0, 1].flatMap((row) => [-1, 0, 1].flatMap((column) => {
    const sourceY = tileY + row
    if (sourceY < 0 || sourceY >= scale) return []
    const sourceX = (tileX + column + scale) % scale

    const left = (tileX + column - x) * EVENT_MAP_TILE_SIZE
    const top = (sourceY - y) * EVENT_MAP_TILE_SIZE
    if (left >= 160 || left + EVENT_MAP_TILE_SIZE <= -160 || top >= 90 || top + EVENT_MAP_TILE_SIZE <= -90) return []

    return [{
      center: row === 0 && column === 0,
      url: `https://tile.openstreetmap.org/${zoom}/${sourceX}/${sourceY}.png`,
      left,
      top,
    }]
  }))
}
