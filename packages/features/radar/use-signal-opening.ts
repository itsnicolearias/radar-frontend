import { useCallback, useRef, useState } from "react"
import { signalService } from "@radar/api"
import type { IRadarSignal } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"
import { useRadarStore } from "./use-radar-store"

type RadarPosition = { latitude: number; longitude: number; radius: number }
type Opening = { id: string; signal: IRadarSignal; position?: RadarPosition }

function openingId() {
  if (typeof globalThis.crypto?.randomUUID === "function") return globalThis.crypto.randomUUID()
  // React Native may not expose Web Crypto. This UUID identifies a retry, not a credential.
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (character) => {
    const nibble = Math.floor(Math.random() * 16)
    return (character === "x" ? nibble : (nibble & 3) | 8).toString(16)
  })
}

function isUnavailable(error: unknown) {
  const status = (error as { response?: { status?: number } })?.response?.status
  return status === 404 || status === 410
}

export function useSignalOpening() {
  const active = useRef<Opening | null>(null)
  const [selected, setSelected] = useState<IRadarSignal | null>(null)
  const [error, setError] = useState<"unavailable" | "retry" | null>(null)
  const [loading, setLoading] = useState(false)

  const close = useCallback(() => {
    active.current = null
    setSelected(null)
    setError(null)
    setLoading(false)
  }, [])

  async function record(opening: Opening) {
    const token = useAuthStore.getState().token
    const isAuthor = opening.signal.senderId === useAuthStore.getState().user?.userId
    setError(null)
    setLoading(isAuthor)
    try {
      if (!isAuthor) {
        // Recording an opening is independent of the author's private view count.
        await signalService.recordOpening(opening.signal.signalId, opening.id, opening.position)
        return
      }
      const { viewCount } = await signalService.getSignalById(opening.signal.signalId)
      if (active.current !== opening || useAuthStore.getState().token !== token) return
      if (typeof viewCount !== "number" || !Number.isSafeInteger(viewCount) || viewCount < 0) return
      setSelected({ ...opening.signal, viewCount })
      useRadarStore.setState((state) => ({
        nearbySignals: state.nearbySignals.map((signal) => signal.signalId === opening.signal.signalId
          ? { ...signal, viewCount: Math.max(signal.viewCount ?? 0, viewCount) }
          : signal),
      }))
    } catch (error) {
      if (active.current === opening && useAuthStore.getState().token === token) {
        if (isUnavailable(error)) {
          useRadarStore.getState().removeNearbySignal(opening.signal.signalId)
          setError("unavailable")
        } else if (isAuthor) {
          setError("retry")
        }
      }
    } finally {
      if (active.current === opening) setLoading(false)
    }
  }

  function open(signal: IRadarSignal | undefined, position?: RadarPosition) {
    if (!signal || active.current?.signal.signalId === signal.signalId) return
    const opening = { id: openingId(), signal, position }
    active.current = opening
    setSelected(signal.senderId === useAuthStore.getState().user?.userId ? signal : { ...signal, viewCount: undefined })
    void record(opening)
  }

  const closeFrom = useCallback((userId: string) => {
    if (active.current?.signal.senderId === userId) close()
  }, [close])

  return {
    selected, error, loading, open, close, closeFrom,
    retry: () => { if (active.current && !loading) void record(active.current) },
  }
}
