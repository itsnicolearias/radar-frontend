import { useCallback, useRef, useState } from "react"
import { authService, profileService } from "@radar/api"
import { showFeedback } from "../notifications/use-feedback-store"
import { useAuthStore } from "./use-auth-store"

export function useEmailVerification() {
  const user = useAuthStore((state) => state.user)
  const token = useAuthStore((state) => state.token)
  const pending = Boolean(user?.email && user.isVerified === false)
  const [resendingToken, setResendingToken] = useState<string | null>(null)
  const refreshToken = useRef<string | null>(null)
  const resendToken = useRef<string | null>(null)

  const refresh = useCallback(async () => {
    if (!pending || !token || refreshToken.current === token) return

    refreshToken.current = token
    const previousVisibility = useAuthStore.getState().isVisible
    try {
      const { User } = await profileService.getMyProfile()
      useAuthStore.setState((state) => {
        if (state.token !== token || !state.user || User?.userId !== state.user.userId) return state
        const hasServerVisibility = (typeof User.emailVerificationRequired === "boolean" || User.isVerified) &&
          state.isVisible === previousVisibility
        const isVisible = hasServerVisibility ? User.isVisible ?? state.isVisible : state.isVisible
        return {
          isVisible,
          user: {
            ...state.user,
            isVisible,
            isVerified: User.isVerified,
            emailVerificationRequired: User.emailVerificationRequired,
          },
        }
      })
    } catch {
      // Keep the last known status if the profile request fails.
    } finally {
      if (refreshToken.current === token) refreshToken.current = null
    }
  }, [pending, token])

  const resend = async (messages: { success: string; error: string }) => {
    if (!pending || !user?.email || !token || resendToken.current === token) return

    resendToken.current = token
    setResendingToken(token)
    try {
      await authService.resendVerificationEmail(user.email)
      if (useAuthStore.getState().token === token) showFeedback(messages.success, "success")
    } catch {
      if (useAuthStore.getState().token === token) showFeedback(messages.error, "error")
      void refresh()
    } finally {
      if (resendToken.current === token) {
        resendToken.current = null
        setResendingToken(null)
      }
    }
  }

  return {
    pending,
    required: user?.emailVerificationRequired !== false,
    refresh,
    resend,
    isResending: token !== null && resendingToken === token,
  }
}
