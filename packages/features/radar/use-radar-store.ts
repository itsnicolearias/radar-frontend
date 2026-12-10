import { create } from "zustand"
import { immer } from "zustand/middleware/immer"
import type { IEventResponse, IRadarUser, IRadarSignal } from "@radar/types"
import { hasCoordinates } from "../events/event-location"
import { isRadarEventExpired } from "../events/radar-event-status"

interface RadarState {
  nearbyUsers: IRadarUser[]
  nearbyEvents: IEventResponse[]
  nearbySignals: IRadarSignal[]
  currentLocation: { latitude: number; longitude: number } | null
  isLoading: boolean
  error: string | null
  setNearbyUsers: (users: IRadarUser[]) => void
  setNearbyEvents: (events: IEventResponse[]) => void
  pruneExpiredEvents: (now: number) => void
  setNearbySignals: (signals: IRadarSignal[]) => void
  addNearbySignal: (signal: IRadarSignal) => void
  removeNearbySignal: (signalId: string) => void
  setCurrentLocation: (location: { latitude: number; longitude: number } | null) => void
  addNearbyUser: (user: IRadarUser) => void
  removeNearbyUser: (userId: string) => void
  updateUserLocation: (userId: string, latitude: number, longitude: number) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  reset: () => void
}

export const useRadarStore = create<RadarState>()(
  immer((set) => ({
    nearbyUsers: [],
    nearbyEvents: [],
    nearbySignals: [],
    currentLocation: null,
    isLoading: false,
    error: null,
    setNearbyUsers: (users) =>
      set((state) => {
        state.nearbyUsers = users
      }),
    setNearbyEvents: (events) =>
      set((state) => {
        const now = Date.now()
        state.nearbyEvents = events.filter((event) => !isRadarEventExpired(event, now))
      }),
    pruneExpiredEvents: (now) =>
      set((state) => {
        if (state.nearbyEvents.some((event) => isRadarEventExpired(event, now))) {
          state.nearbyEvents = state.nearbyEvents.filter((event) => !isRadarEventExpired(event, now))
        }
      }),
    setNearbySignals: (signals) =>
      set((state) => {
        state.nearbySignals = signals
      }),
    addNearbySignal: (signal) =>
      set((state) => {
        const exists = state.nearbySignals.find((s) => s.signalId === signal.signalId)
        if (!exists) {
          state.nearbySignals.push(signal)
        }
      }),
    removeNearbySignal: (signalId) =>
      set((state) => {
        state.nearbySignals = state.nearbySignals.filter((s) => s.signalId !== signalId)
      }),
    setCurrentLocation: (location) =>
      set((state) => {
        if (location === null || (hasCoordinates(location) &&
            (state.currentLocation?.latitude !== location.latitude || state.currentLocation?.longitude !== location.longitude))) {
          state.currentLocation = location
        }
      }),
    addNearbyUser: (user) =>
      set((state) => {
        const exists = state.nearbyUsers.find((u) => u.userId === user.userId)
        if (!exists) {
          state.nearbyUsers.push(user)
        }
      }),
    removeNearbyUser: (userId) =>
      set((state) => {
        state.nearbyUsers = state.nearbyUsers.filter((u) => u.userId !== userId)
      }),
    updateUserLocation: (userId, latitude, longitude) =>
      set((state) => {
        const user = state.nearbyUsers.find((u) => u.userId === userId)
        if (user) {
          user.lastLatitude = latitude
          user.lastLongitude = longitude
        }
      }),
    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),
    setError: (error) =>
      set((state) => {
        state.error = error
      }),
    reset: () =>
      set((state) => {
        state.nearbyUsers = []
        state.nearbyEvents = []
        state.nearbySignals = []
        state.currentLocation = null
        state.isLoading = false
        state.error = null
      }),
  })),
)
