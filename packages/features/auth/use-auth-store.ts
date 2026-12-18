import { useConnectionStore } from "../connection/use-connection-store"
import { useChatStore } from "../chat/use-chat-store"
import { create } from "zustand"
import type { IUser, IProfile } from "@radar/types"
import { userService, authService } from "@radar/api"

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

export function visible(user?: Partial<IUser> | null) {
  return user?.invisibleMode !== true && user?.isVisible === true
}
interface AuthState {
  hydrated: boolean
  refreshProfile: () => Promise<void>
  user: Partial<IUser> | null
  profile: IProfile | null
  token: string | null
  isAuthenticated: boolean
  welcomePending: boolean
  dismissWelcome: () => void
  isVisible: boolean
  visibilityUpdating: boolean
  rehydrate: () => Promise<void>
  setAuth: (
    user: Partial<IUser>,
    profile: IProfile | null,
    token: string,
    welcomePending?: boolean,
  ) => Promise<void>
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
  hydrated: false,
  refreshProfile: async () => {
    const token = get().token
    if (!token) return
    const { profileService } = await import("@radar/api")
    const before = get().user
    const profile = await profileService.getMyProfile(token)
    set((state) => {
      if (state.token !== token || profile.User?.userId !== state.user?.userId) return state
      const user = { ...state.user, ...profile.User }
      if (
        state.visibilityUpdating ||
        before?.isVisible !== state.user?.isVisible ||
        before?.invisibleMode !== state.user?.invisibleMode
      ) {
        user.isVisible = state.isVisible
        user.invisibleMode = state.user?.invisibleMode
      }
      return { user, profile, isVisible: visible(user) }
    })
  },
  welcomePending: false,
  dismissWelcome: () => set({ welcomePending: false }),
  isVisible: false,
  visibilityUpdating: false,
  rehydrate: async () => {
    const previousToken = get().token
    try {
      const token = await getToken()
      if (get().token !== previousToken) return
      if (!token) {
        set({
          user: null,
          profile: null,
          token: null,
          isAuthenticated: false,
          isVisible: false,
          welcomePending: false,
          visibilityUpdating: false,
        })
        return
      }

      const { profileService } = await import("@radar/api")
      const response = await profileService.getMyProfile(token)
      if (get().token !== previousToken) return

      set({
        user: (response?.User as Partial<IUser>) ?? null,
        profile: (response as unknown as IProfile) ?? null,
        token,
        isAuthenticated: true,
        isVisible: visible(response.User),
      })
    } catch (error) {
      if (get().token !== previousToken) return
      try {
        await removeToken()
      } catch (e) {
        // ignore
      }
      set({
        user: null,
        profile: null,
        token: null,
        isAuthenticated: false,
        isVisible: false,
        welcomePending: false,
        visibilityUpdating: false,
      })
    } finally {
      set({ hydrated: true })
    }
  },
  setAuth: async (user, profile, token, welcomePending = false) => {
    if (!profile?.User) {
      const { profileService } = await import("@radar/api")
      profile = await profileService.getMyProfile(token)
    }
    if (!user.userId || profile?.User?.userId !== user.userId) throw Error("Profile mismatch")
    user = { ...user, ...profile.User }
    await saveToken(token)
    set({
      user,
      profile,
      welcomePending: welcomePending || !user.displayName?.trim() || user.onboardingCompletedAt === null,
      token,
      hydrated: true,
      isAuthenticated: true,
      visibilityUpdating: false,
      isVisible: visible(user),
    })
  },
  setProfile: (profile) => set({ profile }),
  setUser: (user) => set({ user, isVisible: visible(user) }),
  toggleVisibility: async () => {
    const { isVisible: previous, token, visibilityUpdating, user: original } = get()
    if (!token || visibilityUpdating) return
    set({ isVisible: false, visibilityUpdating: true })

    function synchronize(isVisible: boolean, invisibleMode = !isVisible) {
      set((state) =>
        state.token === token
          ? {
              isVisible,
              visibilityUpdating: false,
              user: state.user ? { ...state.user, isVisible, invisibleMode } : null,
            }
          : state,
      )
    }

    try {
      const { isVisible, invisibleMode } = await userService.toggleVisibility({ isVisible: !previous })
      synchronize(isVisible, invisibleMode)
    } catch (error) {
      if (get().token !== token) return
      if (
        !previous &&
        original?.isVerified === false &&
        (error as { response?: { status: number } }).response?.status === 403
      ) {
        set({ user: { ...get().user, emailVerificationRequired: true } })
      }
      try {
        const user = await userService.getSelf()
        synchronize(visible(user), user.invisibleMode)
      } catch {
        synchronize(previous, original?.invisibleMode ?? false)
      }
    }
  },
  logout: () => {
    const token = get().token
    if (token) void authService.logout(token).catch(() => {})
    // limpieza local (fire-and-forget)
    removeToken().catch(() => {
      /* noop */
    })
    set({
      user: null,
      profile: null,
      token: null,
      isAuthenticated: false,
      isVisible: false,
      welcomePending: false,
      visibilityUpdating: false,
    })
  },
}))

useAuthStore.subscribe((current, previous) => {
  if (previous.token && previous.token !== current.token) {
    useConnectionStore.getState().reset()
    useChatStore.getState().reset()
  }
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
