import { useEffect } from "react"
import { create } from "zustand"
import { userService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { useRadarStore } from "../radar/use-radar-store"
import { foreground, locateOnce } from "./locate"

export const usePresence = create<{ status: string; enabled: boolean; renewAfterSeconds: number }>(() => ({
  status: "pending",
  renewAfterSeconds: 60,
  enabled: false,
}))
let generation = 0
function stop(status = "pending", token = useAuthStore.getState().token) {
  generation++
  if (token && usePresence.getState().enabled) void userService.clearPresence(token).catch(() => {})
  usePresence.setState({ status, enabled: false })
  useRadarStore.getState().reset()
}
useAuthStore.subscribe((state, prev) => {
  if (prev.token !== state.token || (!state.isVisible && prev.isVisible)) {
    stop("pending", prev.token)
  }
})
async function renew(prompt: boolean) {
  const { token, isVisible } = useAuthStore.getState()
  if (!token || !isVisible) return
  const id = ++generation
  if (prompt) usePresence.setState({ status: "loading" })
  try {
    const coords = await locateOnce(prompt)
    if (id !== generation) return
    const { renewAfterSeconds = 60 } = await userService.updateLocation(coords)
    if (id !== generation) {
      if (!usePresence.getState().enabled || useAuthStore.getState().token !== token)
        void userService.clearPresence(token).catch(() => {})
      return
    }
    useRadarStore.getState().setCurrentLocation(coords)
    usePresence.setState({ status: "granted", enabled: true, renewAfterSeconds })
  } catch (err) {
    if (id === generation)
      stop(
        (err as { response?: { status: number } }).response?.status === 403
          ? "verification"
          : (err as Error).message,
      )
  }
}
export const activate = () => renew(true)
export function useGeolocation(active = false) {
  const renewAfterSeconds = usePresence((s) => s.renewAfterSeconds)
  const enabled = usePresence((s) => s.enabled)
  useEffect(() => {
    if (!active || !enabled) return
    let timer: ReturnType<typeof setInterval> | undefined
    let first = true
    const off = foreground((visible) => {
      clearInterval(timer)
      if (visible) {
        if (!first) void renew(false)
        timer = setInterval(() => void renew(false), renewAfterSeconds * 1000)
      } else {
        generation++
        useRadarStore.getState().reset()
        usePresence.setState({ status: "loading" })
        const { token } = useAuthStore.getState()
        if (token) void userService.clearPresence(token).catch(() => {})
      }
      first = false
    })
    return () => {
      clearInterval(timer)
      off()
    }
  }, [enabled, active, renewAfterSeconds])
}
