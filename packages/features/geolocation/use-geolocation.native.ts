"use client"

import { useState, useEffect } from "react"
import * as Location from "expo-location"
import { emitSocketEvent, userService } from "@radar/api"
import { useRadarStore } from "../radar/use-radar-store"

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

  useEffect(() => {
    if (!enableTracking) {
      setCurrentLocation(null)
      return
    }

    let active = true

    let subscription: Location.LocationSubscription | null = null

    const startTracking = async () => {
      try {
        // Request permissions
        const { status } = await Location.requestForegroundPermissionsAsync()
        if (!active) return
        if (status !== "granted") {
          setState((prev) => ({
            ...prev,
            error: "Permiso de ubicación denegado",
            isLoading: false,
          }))
          return
        }

        // Get initial position
        const location = await Location.getCurrentPositionAsync({
          accuracy: Location.Accuracy.High,
        })

        if (!active) return
        const { latitude, longitude } = location.coords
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

        if (!active) return
        // Watch position changes
        subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 30000, // Update every 30 seconds
            distanceInterval: 50, // Or when moved 50 meters
          },
          async (location) => {
            if (!active) return
            const { latitude, longitude } = location.coords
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
              console.error("[v0] Error updating location:", error)
            }
          },
        )
        if (!active) subscription.remove()
      } catch (error) {
        if (!active) return
        setState((prev) => ({
          ...prev,
          error: error instanceof Error ? error.message : "Error desconocido",
          isLoading: false,
        }))
      }
    }

    startTracking()

    return () => {
      active = false
      if (subscription) {
        subscription.remove()
      }
    }
  }, [enableTracking, setCurrentLocation])

  return state
}
