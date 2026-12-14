import { useEffect, useState } from "react"
import { userService } from "@radar/api"
import type { IUserProfilePreview } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"

const minimumLength = 2

export function useUserDirectory(enabled: boolean) {
  const token = useAuthStore((state) => state.token)
  const [query, setQuery] = useState("")
  const [page, setPage] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<{
    key: string
    page: number
    attempt: number
    users: IUserProfilePreview[]
    hasMore: boolean
    error?: boolean
  }>()
  const normalized = query.trim().replace(/^@/, "").toLowerCase()
  const key = JSON.stringify([token, normalized])
  const searching = normalized.length >= minimumLength
  const current = state?.key === key ? state : undefined
  const settled = current?.page === page && current.attempt === attempt

  useEffect(() => {
    if (!enabled || !token || !searching) return
    const request = new AbortController()
    const timer = setTimeout(async () => {
      try {
        const response = await userService.search(normalized, page, request.signal)
        if (request.signal.aborted) return
        setState((previous) => ({
          key,
          page,
          attempt,
          hasMore: response.hasMore,
          users: page > 1 && previous?.key === key ? [...previous.users, ...response.users] : response.users,
        }))
      } catch {
        if (request.signal.aborted) return
        setState((previous) => ({
          key, page, attempt, users: previous?.key === key ? previous.users : [], hasMore: false, error: true,
        }))
      }
    }, 300)
    return () => {
      clearTimeout(timer)
      request.abort()
    }
  }, [attempt, enabled, key, normalized, page, searching, token])

  return {
    query,
    changeQuery: (value: string) => {
      if (value.trim().replace(/^@/, "").toLowerCase() !== normalized) {
        setPage(1)
        setState(undefined)
      }
      setQuery(value)
    },
    searching,
    isLoading: searching && !settled,
    hasMore: settled && current?.hasMore === true,
    error: settled && current?.error === true,
    users: current?.users ?? [],
    loadMore: () => setPage((previous) => previous + 1),
    retry: () => setAttempt((previous) => previous + 1),
  }
}
