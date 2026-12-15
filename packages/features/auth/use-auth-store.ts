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
  return user?.invisibleMode !== true && user?.isVisible !== false
}
interface AuthState {
  hydrated: boolean
  refreshProfile: () => Promise<void>
  user: Partial<IUser> | null
  profile: IProfile | null
  token: string | null
  isAuthenticated: boolean
  isVisible: boolean
  visibilityUpdating: boolean
  rehydrate: () => Promise<void>
  setAuth: (user: Partial<IUser>, profile: IProfile | null, token: string) => Promise<void>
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
    const profile = await profileService.getMyProfile()
    set((state) => {
      if (state.token !== token) return state
      const user = { ...state.user, ...profile.User }
      return { user, profile, isVisible: visible(user) }
    })
  },
  isVisible: true,
  visibilityUpdating: false,
  rehydrate: async () => {
    try {
      const token = await getToken()
      if (!token) {
        set({ user: null, profile: null, token: null, isAuthenticated: false, visibilityUpdating: false })
        return
      }

      const { profileService } = await import("@radar/api")
      const response = await profileService.getMyProfile()

      set({
        user: (response?.User as Partial<IUser>) ?? null,
        profile: (response as unknown as IProfile) ?? null,
        token,
        isAuthenticated: true,
        isVisible: visible(response.User),
      })
    } catch (error) {
      try {
        await removeToken()
      } catch (e) {
        // ignore
      }
      set({ user: null, profile: null, token: null, isAuthenticated: false, visibilityUpdating: false })
    } finally {
      set({ hydrated: true })
    }
  },
  setAuth: async (user, profile, token) => {
    await saveToken(token)
    set({
      user,
      profile: profile ?? user.Profile ?? null,
      token,
      hydrated: true,
      isAuthenticated: true,
      visibilityUpdating: false,
      isVisible: visible(user),
    })
    if (!profile && !user.Profile)
      await get()
        .refreshProfile()
        .catch(() => {})
  },
  setProfile: (profile) => set({ profile }),
  setUser: (user) => set({ user, isVisible: visible(user) }),
  toggleVisibility: async () => {
    const { isVisible: previous, token, visibilityUpdating } = get()
    if (!token || visibilityUpdating) return
    set({ isVisible: !previous, visibilityUpdating: true })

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
      const { isVisible } = await userService.toggleVisibility({ isVisible: !previous })
      synchronize(isVisible, previous)
    } catch {
      try {
        const user = await userService.getSelf()
        synchronize(visible(user), user.invisibleMode)
      } catch {
        synchronize(previous)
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
    set({ user: null, profile: null, token: null, isAuthenticated: false, visibilityUpdating: false })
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
