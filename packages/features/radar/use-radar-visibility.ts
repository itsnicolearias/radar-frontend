import { useEffect } from "react"
import { useSocket } from "../socket/use-socket"
import type { Coordinates } from "../events/event-location"
import { useRadarStore } from "./use-radar-store"

type VisibilityChange = { userId: string; isVisible: boolean }

export function useRadarVisibility(
  active: boolean,
  location: Coordinates | null,
  radius: number,
  refresh: () => void,
  closeHiddenSignal: (userId: string) => void,
) {
  const socket = useSocket()
  useEffect(() => {
    if (!socket || !active || !location || radius <= 0) return

    function watch() {
      socket?.emit("radar:watch", { ...location, radius })
    }

    function reconcile(event: VisibilityChange) {
      if (!event.isVisible) {
        useRadarStore.setState((state) => ({
          nearbyUsers: state.nearbyUsers.filter((user) => user.userId !== event.userId),
          nearbySignals: state.nearbySignals.filter((signal) => signal.senderId !== event.userId),
        }))
        closeHiddenSignal(event.userId)
      }
      refresh()
    }

    function reconnect() {
      watch()
      refresh()
    }

    function changed({ eventId }: { eventId?: string } = {}) {
      if (eventId)
        useRadarStore.setState((s) => ({ nearbyEvents: s.nearbyEvents.filter((e) => e.eventId !== eventId) }))
      refresh()
    }
    const timer = setInterval(refresh, 60000)
    socket.on("radar:changed", refresh)
    socket.on("events:changed", changed)
    socket.on("radar:visibility-changed", reconcile)
    socket.on("connect", reconnect)
    if (socket.connected) watch()
    return () => {
      clearInterval(timer)
      socket.off("radar:changed", refresh)
      socket.off("events:changed", changed)
      socket.off("radar:visibility-changed", reconcile)
      socket.off("connect", reconnect)
      if (socket.connected) socket.emit("radar:unwatch")
    }
  }, [active, closeHiddenSignal, location, radius, refresh, socket])
}
