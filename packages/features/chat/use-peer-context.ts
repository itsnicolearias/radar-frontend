import { useEffect, useState } from "react"
import { userService } from "@radar/api"
import type { IUserProfilePreview } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"

export function usePeerContext(userId: string, cached?: IUserProfilePreview, enabled = true) {
  const token = useAuthStore((state) => state.token)
  const me = useAuthStore((state) => state.user?.userId)
  const [result, setResult] = useState<{
    userId: string
    token: string
    peer?: IUserProfilePreview
    error?: boolean
  }>()
  const [attempt, setAttempt] = useState(0)
  const ready = Boolean(cached?.displayName?.trim() && cached.Profile?.photoUrl !== undefined)
  const current = result?.userId === userId && result.token === token ? result : undefined
  const needsLookup = Boolean(enabled && token && userId && userId !== me && !ready)

  useEffect(() => {
    if (!needsLookup || !token) return
    const request = new AbortController()
    void userService.getContext(userId, request.signal).then(
      (peer) => { if (!request.signal.aborted) setResult({ userId, token, peer }) },
      () => { if (!request.signal.aborted) setResult({ userId, token, error: true }) },
    )
    return () => request.abort()
  }, [needsLookup, token, userId, attempt])

  return {
    peer: current?.peer ? { ...cached, ...current.peer, distance: cached?.distance } : cached,
    loading: needsLookup && !current,
    error: needsLookup && current?.error === true,
    retry: () => {
      setResult(undefined)
      setAttempt((previous) => previous + 1)
    },
  }
}
