// src/lib/axiosClient.ts
import {sanitizeLocation} from "../../packages/features/radar/proximity"
import axios from "axios"
import { emitLogout } from "../../packages/common/event-bus"
import { API_BASE_URL } from "@radar/config"

// Storage helpers
let SecureStore: any = null

try {
  SecureStore = require("expo-secure-store")
} catch (e) {
  SecureStore = null
}

export const axiosRequestor = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    'ngrok-skip-browser-warning': 'true'
  },
})

// helper: get token from the best available storage
async function getToken(): Promise<string | null> {
  // 1) if running on web and localStorage is available — use it
  if (typeof window !== "undefined" && window.localStorage) {
    return window.localStorage.getItem("radar_token")
  }

  // 2) if SecureStore is available (expo) prefer it
  if (SecureStore && SecureStore.getItemAsync) {
    try {
      const t = await SecureStore.getItemAsync("radar_token")
      return t
    } catch (e) {
      // fallback
    }
  }

  return null
}

async function removeToken(): Promise<void> {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.removeItem("radar_token")
      return
    }
    if (SecureStore && SecureStore.deleteItemAsync) {
      await SecureStore.deleteItemAsync("radar_token")
      return
    }
  } catch (e) {
    // ignore
  }
}

// A failed sign-in is not an expired session. Linking supplies a fresh, explicit JWT.
const authRequests = new Set(["/auth/google", "/auth/google/link", "/auth/login", "/auth/register", "/auth/forgot-password", "/auth/reset-password"])

// Request interceptor - supports async token retrieval
axiosRequestor.interceptors.request.use(
  async (config) => {
    if (config.headers.Authorization || authRequests.has(config.url ?? "")) return config
    try {
      const token = await getToken()
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`
      }
    } catch (e) {
      // ignore token retrieval errors
    }
    return config
  },
  (error) => {
    return Promise.reject(error)
  },
)

// Response interceptor for error handling
axiosRequestor.interceptors.response.use(
  (response) => {sanitizeLocation(response.data);return response},
  async (error) => {
    if (error?.response?.status === 401 && !authRequests.has(error.config?.url)) {
      try {
        // A profile lookup can use a new JWT before it becomes the stored session.
        const token = await getToken()
        if (!token || error.config?.headers?.Authorization !== `Bearer ${token}`) return Promise.reject(error)
        await removeToken()
      } catch (e) {
        // ignore
      }
      emitLogout()
    }
    return Promise.reject(error)
  },
)

export default axiosRequestor
