import { create } from "zustand"
import { immer } from "zustand/middleware/immer"
import type { IEventResponse } from "@radar/types"

interface EventsState {
  events: IEventResponse[]
  myEvents: IEventResponse[]
  isLoading: boolean
  error: string | null
  revision: number
  selectedCategory: string | null
  setEvents: (events: IEventResponse[], page?: { count: number; viewerId?: string }) => void
  setMyEvents: (events: IEventResponse[]) => void
  saveOwnedEvent: (event: IEventResponse) => void
  addEvent: (event: IEventResponse) => void
  updateEvent: (eventId: string, event: Partial<IEventResponse>) => void
  removeEvent: (eventId: string) => void
  toggleInterest: (eventId: string, userId: string) => void
  setInterest: (eventId: string, userId: string, interested?: boolean) => void
  setSelectedCategory: (category: string | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  reset: () => void
}

const initialState = {
  events: [],
  myEvents: [],
  isLoading: false,
  error: null,
  selectedCategory: null,
  revision: 0,
}

export const useEventsStore = create<EventsState>()(
  immer((set, get) => ({
    ...initialState,

    setEvents: (events, page) =>
      set((state) => {
        const refreshed = new Map(events.map((event) => [event.eventId, event]))
        state.myEvents = state.myEvents.map((event) => refreshed.get(event.eventId) ?? event)
        const savedOutsidePage = page?.viewerId && page.count > events.length
          ? state.myEvents.filter((event) => event.userId === page.viewerId && !refreshed.has(event.eventId))
          : []
        state.events = [...savedOutsidePage, ...events]
      }),

    setMyEvents: (events) =>
      set((state) => {
        state.myEvents = events
      }),

    saveOwnedEvent: (event) =>
      set((state) => {
        state.revision++
        for (const list of [state.events, state.myEvents]) {
          const index = list.findIndex(({ eventId }) => eventId === event.eventId)
          if (index === -1) list.unshift(event)
          else list[index] = { ...list[index], ...event }
        }
      }),

    addEvent: (event) =>
      set((state) => {
        state.revision++
        state.events.unshift(event)
        state.myEvents.unshift(event)
      }),

    updateEvent: (eventId, updatedEvent) =>
      set((state) => {
        state.revision++
        const index = state.events.findIndex((e) => e.eventId === eventId)
        if (index !== -1) {
          state.events[index] = { ...state.events[index], ...updatedEvent }
        }
        const myIndex = state.myEvents.findIndex((e) => e.eventId === eventId)
        if (myIndex !== -1) {
          state.myEvents[myIndex] = { ...state.myEvents[myIndex], ...updatedEvent }
        }
      }),

    removeEvent: (eventId) =>
      set((state) => {
        state.revision++
        state.events = state.events.filter((e) => e.eventId !== eventId)
        state.myEvents = state.myEvents.filter((e) => e.eventId !== eventId)
      }),

    toggleInterest: (eventId, userId) => get().setInterest(eventId, userId),

    setInterest: (eventId, userId, interested) =>
      set((state) => {
        for (const list of [state.events, state.myEvents]) {
          const event = list.find((e) => e.eventId === eventId)
          if (!event) continue

          const hadInterestList = Array.isArray(event.InterestedUsers)
          const interestedUsers = event.InterestedUsers ?? []
          const wasInterested = event.isInterested ?? interestedUsers.some((user) => user.userId === userId)
          if (interested === wasInterested) continue
          event.isInterested = !wasInterested
          event.InterestedUsers = wasInterested
            ? interestedUsers.filter((user) => user.userId !== userId)
            : [...interestedUsers, { userId }]
          const change = wasInterested ? -1 : 1
          if (event.interestedCount != null) {
            event.interestedCount = Math.max(0, event.interestedCount + change)
          }
          if (event.attendeesCount != null) {
            event.attendeesCount = Math.max(0, event.attendeesCount + change)
          }
          if (event.interestedCount == null && event.attendeesCount == null && !hadInterestList) {
            event.interestedCount = null
          }
        }
      }),

    setSelectedCategory: (category) =>
      set((state) => {
        state.selectedCategory = category
      }),

    setLoading: (loading) =>
      set((state) => {
        state.isLoading = loading
      }),

    setError: (error) =>
      set((state) => {
        state.error = error
      }),

    reset: () => set(initialState),
  })),
)
