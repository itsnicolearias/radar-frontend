"use client"

import { useState, useEffect } from "react"
import { emitSocketEvent, userService } from "@radar/api"
import { useRadarStore } from "../radar/use-radar-store"
import { explicitRadarActivation } from "@radar/config"
import { useAuthStore } from "../auth/use-auth-store"
import type { Coordinates } from "../events/event-location"

export function foregroundPosition(signal: AbortSignal): Promise<Coordinates> {
  return new Promise((resolve, reject) => {
    if (signal.aborted || !navigator.geolocation) return reject(new Error("Location unavailable"))
    navigator.geolocation.getCurrentPosition(({ coords }) => resolve(coords), reject, {
      enableHighAccuracy: true, timeout: 10000, maximumAge: 0,
    })
  })
}

interface GeolocationState {
  latitude: number | null
  longitude: number | null
  error: string | null
  isLoading: boolean
}

export const useGeolocation = (enableTracking = true) => {
  const [state, setState] = useState<GeolocationState>({
    latitude: null,
    longitude: null,
    error: null,
    isLoading: true,
  })

  const { setCurrentLocation } = useRadarStore()
  const sessionId = useAuthStore((state) => state.sessionId)
  const visible = useAuthStore((state) => state.isVisible && !state.visibilityUpdating)
  const tracking = enableTracking && (!explicitRadarActivation || visible)

  useEffect(() => {
    if (!tracking) {
      setCurrentLocation(null)
      return
    }

    let active = true
    // Activation already supplied a fresh fix. Start watching without requesting it again.
    let initial = explicitRadarActivation ? useRadarStore.getState().currentLocation : null

    // Check if geolocation is supported
    if (!navigator.geolocation) {
      setState((prev) => ({
        ...prev,
        error: "Geolocalización no soportada",
        isLoading: false,
      }))
      return
    }

    // Get initial position
    if (!initial) navigator.geolocation.getCurrentPosition(
      async (position) => {
        if (!active) return
        const { latitude, longitude } = position.coords
        setState({
          latitude,
          longitude,
          error: null,
          isLoading: false,
        })
        setCurrentLocation({ latitude, longitude })

        // Update location on server
        try {
          await userService.updateLocation({ latitude, longitude })
          emitSocketEvent("update-location", { latitude, longitude })
        } catch (error) {
          console.error("[v0] Error updating location:", error)
        }
      },
      (error) => {
        if (!active) return
        setState((prev) => ({
          ...prev,
          error: error.message,
          isLoading: false,
        }))
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      },
    )

    // Watch position changes
    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        if (!active) return
        const { latitude, longitude } = position.coords
        const firstFix = initial
        initial = null
        if (firstFix?.latitude === latitude && firstFix.longitude === longitude) return
        setState((prev) => ({
          ...prev,
          latitude,
          longitude,
        }))
        setCurrentLocation({ latitude, longitude })

        // Update location on server
        try {
          await userService.updateLocation({ latitude, longitude })
          emitSocketEvent("update-location", { latitude, longitude })
        } catch (error) {
          console.log("[v0] Geolocation watch error:", error)
        }
      },
      (error) => {
        if (!active) return
        console.log("[v0] Geolocation watch error:", error)
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 30000, // Update every 30 seconds
      },
    )

    return () => {
      active = false
      navigator.geolocation.clearWatch(watchId)
    }
  }, [tracking, sessionId, setCurrentLocation])

  return state
}
