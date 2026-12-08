import { useMemo } from "react"
import { useAuthStore } from "../auth/use-auth-store"
import { parseCoordinates, type Coordinates } from "../events/event-location"
import { useRadarStore } from "./use-radar-store"

export function useSearchLocation() {
  const live = useRadarStore((state) => state.currentLocation)
  const latitude = useAuthStore((state) => state.user?.lastLatitude)
  const longitude = useAuthStore((state) => state.user?.lastLongitude)
  return useMemo(() => live ?? parseCoordinates(latitude, longitude), [live, latitude, longitude])
}

export function isCurrentSearchLocation(location: Coordinates) {
  const { user } = useAuthStore.getState()
  const current = useRadarStore.getState().currentLocation ?? parseCoordinates(user?.lastLatitude, user?.lastLongitude)
  return current?.latitude === location.latitude && current.longitude === location.longitude
}
