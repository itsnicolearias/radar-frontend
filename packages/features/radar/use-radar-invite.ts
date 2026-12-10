import { useEffect, useRef, useState } from "react"
import { radarService, userService } from "@radar/api"
import { useAuthStore } from "../auth/use-auth-store"
import { useRadarStore } from "./use-radar-store"

export const radarRegistrationUrl = "https://use-radar.vercel.app/es/register"
const inviteRadius = 10_000

export function useRadarInvite(active: boolean, eventsRevision: number) {
  const token = useAuthStore((state) => state.token)
  const eligible = useAuthStore((state) => state.user?.radarInvitePending === true && state.user.isVerified)
  const location = useRadarStore((state) => state.currentLocation)
  const [offeredToken, setOfferedToken] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(false)
  const completing = useRef(false)
  const visible = Boolean(active && token && eligible && location && offeredToken === token)

  async function complete() {
    await userService.completeRadarInvite()
    useAuthStore.setState((state) => state.token === token && state.user
      ? { user: { ...state.user, radarInvitePending: false } }
      : state)
  }

  useEffect(() => {
    if (!active || !token || !eligible || !location || offeredToken === token) return
    let stale = false
    void radarService.getNearby(location.latitude, location.longitude, inviteRadius, token, eventsRevision).then(async (result) => {
      if (stale || useAuthStore.getState().token !== token || !useAuthStore.getState().isVisible ||
        useRadarStore.getState().currentLocation !== location) return
      if (result.users.length === 0) {
        setOfferedToken(token)
        setError(false)
      } else {
        await complete()
      }
    }).catch(() => {
      // A failed scan or acknowledgement cannot be treated as an empty scan.
    })
    return () => { stale = true }
  }, [active, eligible, eventsRevision, location, offeredToken, token])

  async function dismiss(share?: () => Promise<boolean>) {
    if (completing.current || !visible) return
    completing.current = true
    setBusy(true)
    setError(false)
    try {
      if (share && !await share()) return
      if (useAuthStore.getState().token === token) await complete()
    } catch {
      setError(true)
    } finally {
      completing.current = false
      setBusy(false)
    }
  }

  return { visible, busy, error, dismiss }
}
