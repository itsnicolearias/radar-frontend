import { create } from "zustand"
import type { IUser, IProfile } from "@radar/types"
import { explicitRadarActivation } from "@radar/config"
import { radarVisible, rememberDismissal, shouldWelcome } from "./welcome-session"
import { profileService, userService } from "@radar/api"
import { useRadarStore } from "../radar/use-radar-store"

// helpers de storage (lazy require para no romper web bundle)
let SecureStore: any = null
try {
  SecureStore = require("expo-secure-store")
} catch (e) {
  SecureStore = null
}

const TOKEN_KEY = "radar_token"

async function saveToken(token: string | null) {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      if (token === null) {
        window.localStorage.removeItem(TOKEN_KEY)
      } else {
        window.localStorage.setItem(TOKEN_KEY, token)
      }
      return
    }

    if (SecureStore && SecureStore.setItemAsync) {
      if (token === null) {
        await SecureStore.deleteItemAsync(TOKEN_KEY)
      } else {
        await SecureStore.setItemAsync(TOKEN_KEY, token)
      }
      return
    }
  } catch (e) {
    // no queremos romper la app por un fallo de storage en dev
    // pero lo logeamos para debuggueo
    console.warn("saveToken error", e)
  }
}

async function getToken(): Promise<string | null> {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      return window.localStorage.getItem(TOKEN_KEY)
    }
    if (SecureStore && SecureStore.getItemAsync) {
      const t = await SecureStore.getItemAsync(TOKEN_KEY)
      return t
    }
  } catch (e) {
    // ignore
  }
  return null
}

async function removeToken() {
  await saveToken(null)
}

interface AuthState {
  user: Partial<IUser> | null
  profile: IProfile | null
  token: string | null
  isAuthenticated: boolean
  sessionId: number
  welcomePending: boolean
  openWelcome: () => void
  dismissWelcome: () => void
  isVisible: boolean
  visibilityUpdating: boolean
  rehydrate: () => Promise<void>
  setAuth: (user: Partial<IUser>, profile: IProfile | null, token: string, welcomePending?: boolean) => Promise<void>
  setProfile: (profile: IProfile) => void
  setUser: (user: IUser) => void
  toggleVisibility: () => Promise<void>
  logout: () => void
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  token: null,
  isAuthenticated: false,
  sessionId: 0,
  welcomePending: false,
  openWelcome: () => set({ welcomePending: true }),
  dismissWelcome: () => {
    if (explicitRadarActivation) rememberDismissal(get().user?.userId)
    set({ welcomePending: false })
  },
  isVisible: false,
  visibilityUpdating: false,
  rehydrate: async () => {
    const { token: previousToken, sessionId } = get()
    try {
      const token = await getToken()
      if (get().sessionId !== sessionId) return
      if (token && token === previousToken) return
      if (!token) {
        set({ user: null, profile: null, token: null, isAuthenticated: false, isVisible: false, welcomePending: false, visibilityUpdating: false })
        return
      }

      const response = await profileService.getMyProfile(token)
      if (get().sessionId !== sessionId) return

      set({
        user: response.User,
        profile: response,
        token,
        isAuthenticated: true,
        sessionId: get().sessionId + 1,
        welcomePending: shouldWelcome(response.User),
        isVisible: radarVisible(response.User),
      })
    } catch (error) {
      if (get().sessionId !== sessionId) return
      try {
        await removeToken()
      } catch (e) {
        // ignore
      }
      set({ user: null, profile: null, token: null, isAuthenticated: false, isVisible: false, welcomePending: false, visibilityUpdating: false })
    }
  },
  setAuth: async (user, profile, token, welcomePending = false) => {
    // Password sign-in can omit the effective visibility and public username.
    // Google already supplies the authenticated profile.
    const session = get().sessionId
    if (explicitRadarActivation && !profile?.User && user.userId) {
      const current = await profileService.getMyProfile(token)
      if (current.User?.userId !== user.userId) throw new Error("Profile mismatch")
      profile = current
      user = { ...user, ...current.User }
    }
    if (get().sessionId !== session) return
    await saveToken(token)
    if (get().sessionId !== session) return
    rememberDismissal()
    set({
      user, profile, token, sessionId: session + 1,
      welcomePending: shouldWelcome(user, welcomePending),
      isAuthenticated: true, visibilityUpdating: false, isVisible: radarVisible(user),
    })
  },
  setProfile: (profile) => set({ profile }),
  setUser: (user) => set({ user }),
  toggleVisibility: async () => {
    const { isVisible: previous, token, visibilityUpdating } = get()
    if (!token || visibilityUpdating) return
    set({ isVisible: !previous, visibilityUpdating: true })

    function synchronize(isVisible: boolean) {
      set((state) => state.token === token ? {
        isVisible,
        visibilityUpdating: false,
        user: state.user ? { ...state.user, isVisible } : null,
      } : state)
    }

    try {
      const { isVisible } = await userService.toggleVisibility({ isVisible: !previous })
      synchronize(isVisible)
    } catch (error) {
      console.error("Error toggling visibility:", error)
      try {
        const user = await userService.getSelf()
        synchronize(user.isVisible ?? previous)
      } catch {
        synchronize(previous)
      }
    }
  },
  logout: () => {
    rememberDismissal()
    // limpieza local (fire-and-forget)
    removeToken().catch(() => {
      /* noop */
    })
    set({
      sessionId: get().sessionId + 1, user: null, profile: null, token: null,
      isAuthenticated: false, isVisible: false, welcomePending: false, visibilityUpdating: false,
    })
  },
}))

useAuthStore.subscribe((state, previous) => {
  if (state.sessionId !== previous.sessionId) useRadarStore.getState().setCurrentLocation(null)
})

// Listen for global logout events (dispatched por axios interceptors)
import { onLogout } from "../../common/event-bus"

if (typeof globalThis !== "undefined") {
  onLogout(() => {
    try {
      // quitamos token y limpiamos store
      removeToken().catch(() => {
        /* noop */
      })
    } catch (e) {
      // ignore
    }
    const store = useAuthStore.getState()
    store.logout()
  })
}
