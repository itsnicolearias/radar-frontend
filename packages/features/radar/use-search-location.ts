import type { Coordinates } from "../events/event-location"
import { useRadarStore } from "./use-radar-store"
export function useSearchLocation() {
  return useRadarStore((s) => s.currentLocation)
}
export function isCurrentSearchLocation(location: Coordinates) {
  const current = useRadarStore.getState().currentLocation
  return current?.latitude === location.latitude && current.longitude === location.longitude
}
