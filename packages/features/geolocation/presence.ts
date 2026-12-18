import { useEffect } from "react"
import { create } from "zustand"
import { userService } from "@radar/api"
import type { IUser } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { requiresVerification } from "../auth/use-email-verification"
import { hasCoordinates } from "../events/event-location"
import { useRadarStore } from "../radar/use-radar-store"
import { foreground, locateOnce } from "./locate"

export const usePresence = create(() => ({ status: "pending", enabled: false }))

export function activationBlock(user?: Partial<IUser> | null) {
  if (user?.invisibleMode) return "invisible"
  if (user?.isVerified === false && requiresVerification(user)) return "verification"
}

let generation = 0
let request: AbortController | undefined
function stop(status = "pending", enabled = false) {
  generation++
  request?.abort()
  request = undefined
  usePresence.setState({ status, enabled })
  useRadarStore.getState().reset()
}

useAuthStore.subscribe((state, prev) => {
  if (
    state.token !== prev.token ||
    (!state.isVisible && prev.isVisible) ||
    (state.user?.invisibleMode && !prev.user?.invisibleMode)
  )
    stop()
})

export async function readPosition(activateRadar: boolean) {
  const { token, isVisible, user, visibilityUpdating, refreshProfile } = useAuthStore.getState()
  if (!token || visibilityUpdating || activationBlock(user) || usePresence.getState().status === "loading")
    return false
  if (!activateRadar && (!isVisible || !usePresence.getState().enabled)) return false
  const id = ++generation
  const controller = new AbortController()
  request = controller
  usePresence.setState({ status: "loading" })
  const current = () => id === generation && useAuthStore.getState().token === token
  const off = foreground((active) => {
    if (!active && current()) stop("pending", usePresence.getState().enabled)
  })
  try {
    if (!current()) return false
    const coords = await locateOnce(activateRadar)
    if (!current()) return false
    if (!hasCoordinates(coords)) throw Error("unavailable")
    const result = await userService.updateLocation(
      activateRadar ? { ...coords, activateRadar: true } : coords,
      controller.signal,
      token,
    )
    if (!current()) return false
    if (result?.invisibleMode || result?.isVisible === false) {
      await refreshProfile()
      if (current()) stop()
      return false
    }
    if (activateRadar) await refreshProfile()
    if (!current()) return false
    if (!useAuthStore.getState().isVisible) throw Error("unavailable")
    useRadarStore.getState().setCurrentLocation(coords)
    usePresence.setState({ status: "granted", enabled: true })
    return true
  } catch (err) {
    if (current() && (err as { response?: { status: number } }).response?.status === 403) {
      await refreshProfile().catch(() => {})
      if (!current()) return false
      const { user } = useAuthStore.getState()
      if (user?.isVerified === false) {
        useAuthStore.setState({ user: { ...user, emailVerificationRequired: true } })
        stop("verification")
        return false
      }
    }
    if (current()) stop((err as Error).message)
    return false
  } finally {
    off()
    if (current()) request = undefined
  }
}

function pauseLocation() {
  stop("pending", usePresence.getState().enabled)
}

export function useGeolocation(active: boolean) {
  const enabled = usePresence((s) => s.enabled)
  useEffect(() => {
    if (!active) return
    if (!enabled)
      return () => {
        if (usePresence.getState().status === "loading") stop()
      }
    const off = foreground((visible) => {
      if (!visible) pauseLocation()
      else if (!useRadarStore.getState().currentLocation) void readPosition(false)
    })
    return () => {
      off()
      if (usePresence.getState().enabled) stop("pending", true)
    }
  }, [enabled, active])
}
