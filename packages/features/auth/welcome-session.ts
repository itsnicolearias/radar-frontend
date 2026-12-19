import type { IUser } from "@radar/types"
import { explicitRadarActivation } from "@radar/config"

const dismissedKey = "radar_welcome_dismissed"

export function rememberDismissal(userId?: string) {
  try {
    if (typeof sessionStorage === "undefined") return
    if (userId) sessionStorage.setItem(dismissedKey, userId)
    else sessionStorage.removeItem(dismissedKey)
  } catch {
    // The auth store still remembers dismissal while the application is mounted.
  }
}

export function shouldWelcome(user: Partial<IUser>, newGoogleUser = false) {
  if (!user.userId || user.displayName?.trim()) return false
  if (!explicitRadarActivation) return newGoogleUser || Boolean(user.email && user.isVerified === false)
  try {
    if (typeof sessionStorage !== "undefined" && sessionStorage.getItem(dismissedKey) === user.userId) return false
  } catch {
    // Storage can be unavailable in private browsing.
  }
  return true
}

export function radarVisible(user: Partial<IUser>) {
  return explicitRadarActivation
    ? user.isVisible === true && user.invisibleMode !== true
    : user.isVisible ?? !user.invisibleMode
}

export function canActivate(user?: Partial<IUser> | null) {
  return user?.isVisible === false && user.invisibleMode === false &&
    (user.isVerified === true || user.emailVerificationRequired === false)
}
