import { useEffect, useRef } from "react"
import { userService } from "@radar/api"
import type { IUserProfilePreview } from "@radar/types"
import { useAuthStore } from "../auth/use-auth-store"

export function useDirectoryProfile(onSelect: (user: IUserProfilePreview) => void, enabled: boolean) {
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [enabled])

  return async (preview: IUserProfilePreview) => {
    request.current?.abort()
    const controller = new AbortController()
    request.current = controller
    const token = useAuthStore.getState().token
    const loaded = await userService.getContext(preview.userId, controller.signal).catch(() => preview)
    if (!controller.signal.aborted && token === useAuthStore.getState().token) onSelect(loaded)
  }
}
