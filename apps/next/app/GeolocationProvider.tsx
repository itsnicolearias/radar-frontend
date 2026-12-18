"use client"

import { usePathname } from "next/navigation"
import { useGeolocation } from "@radar/features/geolocation/presence"

export function GeolocationProvider() {
  const path = usePathname()
  useGeolocation(/\/radar\/?$/.test(path))
  return null
}
