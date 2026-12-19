import { useEffect, useRef, useState } from "react"
import { profileService, userService } from "@radar/api"
import { explicitRadarActivation } from "@radar/config"
import { hasCoordinates, type Coordinates } from "../events/event-location"
import { foregroundPosition } from "../geolocation/use-geolocation"
import { useRadarStore } from "../radar/use-radar-store"
import { useNickname, validNickname } from "./nickname"
import { nicknameMessages } from "./nickname-messages"
import { useAuthStore } from "./use-auth-store"
import { canActivate } from "./welcome-session"

type FormError = "invalid" | "failed" | "gps" | "inactive" | "unknown"

export function useWelcomeNickname(locale: string, onClose: () => void) {
  const { user, token, sessionId } = useAuthStore()
  const [value, write] = useNickname(user)
  const [saved, setSaved] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<FormError>()
  const request = useRef<AbortController | null>(null)
  const position = useRef<Coordinates | null>(null)
  const copy = nicknameMessages(locale)
  const needsName = saved || !user?.displayName?.trim()
  const enabled = explicitRadarActivation && needsName
  const eligible = enabled && canActivate(user)
  const userId = user?.userId

  useEffect(() => () => request.current?.abort(), [sessionId, userId])

  function close() {
    request.current?.abort()
    onClose()
  }

  function current() {
    const state = useAuthStore.getState()
    return state.sessionId === sessionId && state.token === token && state.user?.userId === userId &&
      state.welcomePending && !request.current?.signal.aborted
  }

  async function submit(activate: boolean) {
    if (request.current || !current() || !token || !userId) return
    if (!enabled || (saved && !activate)) return close()
    if (activate && !eligible) return
    const displayName = value.trim()
    if (!validNickname(displayName)) return setError("invalid")

    const controller = new AbortController()
    const { signal } = controller
    request.current = controller
    setBusy(true)
    setError(undefined)

    async function confirmActivation() {
      const { User } = await profileService.getMyProfile(token ?? undefined, signal)
      if (!current()) return
      if (User?.userId !== userId || typeof User.isVisible !== "boolean" || typeof User.invisibleMode !== "boolean") {
        throw new Error("Incomplete activation status")
      }
      const visible = User.isVisible && !User.invisibleMode
      if (visible && position.current) useRadarStore.getState().setCurrentLocation(position.current)
      useAuthStore.setState((state) => ({
        isVisible: visible,
        user: { ...state.user, isVisible: visible, invisibleMode: User.invisibleMode },
      }))
      if (visible) close()
      else setError("inactive")
    }

    try {
      if (!saved) {
        try {
          const result = await profileService.updateMyProfile({ User: { displayName } }, { token, signal })
          if (!current()) return
          const updated = result.data?.User
          if (result.success !== true || (updated?.userId && updated.userId !== userId) ||
              (updated?.displayName !== undefined && updated.displayName !== displayName)) {
            return setError("failed")
          }
        } catch {
          if (current()) setError("failed")
          return
        }
        // Only merge the field this form owns. A partial PATCH must never grant visibility.
        write(displayName)
        setSaved(true)
        useAuthStore.setState(({ user, profile }) => ({
          user: { ...user, displayName },
          profile: profile?.User ? { ...profile, User: { ...profile.User, displayName } } : profile,
        }))
      }
      if (!activate) return close()
      // A lost confirmation can mean the first PATCH succeeded. Check before sending anything else.
      if (error === "unknown") return await confirmActivation()
      if (!canActivate(useAuthStore.getState().user)) return setError("inactive")
      try {
        const coords = await foregroundPosition(signal)
        if (!current()) return
        if (!hasCoordinates(coords)) return setError("gps")
        position.current = { latitude: coords.latitude, longitude: coords.longitude }
      } catch {
        if (current()) setError("gps")
        return
      }
      if (!canActivate(useAuthStore.getState().user)) return setError("inactive")
      try {
        await userService.activateRadar(position.current, token, signal)
      } catch {
        // A transport error doesn't tell us whether the server applied the activation.
      }
      if (current()) await confirmActivation()
    } catch {
      if (current()) setError("unknown")
    } finally {
      if (current()) setBusy(false)
      request.current = null
    }
  }

  const status = user?.invisibleMode ? copy.invisible : user?.isVisible ? copy.visible : copy.unavailable
  return {
    copy, close, needsName, enabled, eligible, value, saved, busy,
    change: (text: string) => { write(text); setError(undefined) },
    fieldError: error === "invalid" || error === "failed",
    error: error && copy[error],
    status: eligible ? undefined : status,
    primary: error === "unknown" ? copy.check : saved ? copy.retry : copy.activate,
    secondary: error === "unknown" ? copy.close : saved ? copy.finish : copy.save,
    submit,
  }
}
