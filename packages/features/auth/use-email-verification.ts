import { useCallback, useRef, useState } from "react"
import { authService, profileService } from "@radar/api"
import { useAuthStore } from "./use-auth-store"

// Some servers only communicate their verification policy through a 403 on activation.
export function requiresVerification(user?: { emailVerificationRequired?: boolean } | null) {
  return user?.emailVerificationRequired === true
}

export function useEmailVerification() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const pending = Boolean(user?.email && user.isVerified === false)
  const [delivery, setDelivery] = useState<{ token: string; status: "sending" | "success" | "error" } | null>(null)
  const refreshToken = useRef<string | null>(null)
  const resendToken = useRef<string | null>(null)

  const refresh = useCallback(async () => {
    if (!pending || !token || refreshToken.current === token) return

    refreshToken.current = token
    const { isVisible: previousVisibility, visibilityUpdating } = useAuthStore.getState()
    try {
      const { User } = await profileService.getMyProfile()
      useAuthStore.setState((state) => {
        if (state.token !== token || !state.user || User?.userId !== state.user.userId) return state
        const hasServerVisibility = (typeof User.emailVerificationRequired === "boolean" || User.isVerified) &&
          !visibilityUpdating && !state.visibilityUpdating && state.isVisible === previousVisibility
        const isVisible = state.isVisible && !User.invisibleMode && (!hasServerVisibility || User.isVisible !== false)
        return {
          isVisible,
          user: {
            ...state.user,
            isVisible,
            isVerified: User.isVerified,
            emailVerificationRequired: User.emailVerificationRequired ?? state.user.emailVerificationRequired,
          },
        }
      })
    } catch {
      // Keep the last known status if the profile request fails.
    } finally {
      if (refreshToken.current === token) refreshToken.current = null
    }
  }, [pending, token])

  const resend = async () => {
    if (!pending || !user?.email || !token || resendToken.current === token) return

    resendToken.current = token
    setDelivery({ token, status: "sending" })
    try {
      await authService.resendVerificationEmail(user.email)
      if (useAuthStore.getState().token === token) setDelivery({ token, status: "success" })
    } catch {
      if (useAuthStore.getState().token === token) setDelivery({ token, status: "error" })
      void refresh()
    } finally {
      if (resendToken.current === token) resendToken.current = null
    }
  }

  return {
    pending,
    required: requiresVerification(user),
    refresh,
    resend,
    resendStatus: delivery?.token === token ? delivery.status : null,
  }
}
