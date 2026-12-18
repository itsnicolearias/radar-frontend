import { isAxiosError } from "axios"
import { toByteArray } from "base64-js"
import { z } from "zod"
import { axiosRequestor } from "../../lib/api/axios-client"
import type { IAuthResponse, IResendVerificationEmailResponse, IUserResponse } from "@radar/types"

export interface LoginInput {
  email?: string
  password?: string
}

export interface RegisterInput {
  firstName?: string
  lastName?: string
  email?: string
  password?: string
  language?: "es" | "en"
}

export const googleName = z.string().trim().min(1).max(100).regex(/^\P{Cc}+$/u)

export type GoogleChallenge =
  | { code: "GOOGLE_LINK_REQUIRED"; email: string }
  | { code: "TERMS_REQUIRED" | "REGISTRATION_INCOMPLETE"; missingFields: ("firstName" | "lastName")[] }

export interface GoogleAuthResponse extends IAuthResponse {
  data: IAuthResponse["data"] & { isNewUser: boolean }
}

// The API returns only a code. Read hints for the form after the server checks
// the token. Neither identity nor session state ever comes from these claims.
function googleFormHints(idToken: string) {
  const payload = idToken.split(".")[1]
  const bytes = toByteArray(payload.padEnd(Math.ceil(payload.length / 4) * 4, "="))
  return z.object({
    email: z.email(),
    given_name: googleName.optional().catch(undefined),
    family_name: googleName.optional().catch(undefined),
  }).parse(JSON.parse(new TextDecoder().decode(bytes)))
}

export interface GoogleLoginInput {
  idToken: string
  language: "es" | "en"
  acceptedTerms: boolean
  firstName?: string
  lastName?: string
}

export const authService = {
  async forgotPassword(email: string) {
    await axiosRequestor.post("/auth/forgot-password", { email })
  },
  async resetPassword(token: string, password: string) {
    await axiosRequestor.post("/auth/reset-password", { token, newPassword: password })
  },
  async googleLogin(input: GoogleLoginInput): Promise<GoogleAuthResponse | GoogleChallenge> {
    try {
      const response = await axiosRequestor.post<GoogleAuthResponse>("/auth/google", input, { timeout: 15000 })
      return response.data
    } catch (error) {
      if (!isAxiosError(error)) throw error
      const code = error.response?.data?.code
      if (error.response?.status === 409 && code === "GOOGLE_LINK_REQUIRED") {
        return { code, email: googleFormHints(input.idToken).email }
      }
      if (error.response?.status === 422 && (code === "TERMS_REQUIRED" || code === "REGISTRATION_INCOMPLETE")) {
        const hints = googleFormHints(input.idToken)
        const missingFields: ("firstName" | "lastName")[] = []
        if (!hints.given_name) missingFields.push("firstName")
        if (!hints.family_name) missingFields.push("lastName")
        return { code, missingFields }
      }
      throw error
    }
  },

  async linkGoogle(idToken: string, password: string, radarToken: string): Promise<void> {
    const response = await axiosRequestor.post<{ success: boolean; data: { linked: boolean } }>(
      "/auth/google/link", { idToken, password }, {
        headers: { Authorization: `Bearer ${radarToken}` },
        timeout: 15000,
      },
    )
    if (response.data.success !== true || response.data.data?.linked !== true) {
      throw new Error("Google link not confirmed")
    }
  },

  async register(data: RegisterInput): Promise<IAuthResponse> {
    const response = await axiosRequestor.post<IAuthResponse>("/auth/register", data)
    return response.data
  },

  async logout(token: string) {
    await axiosRequestor.post("/auth/logout", {}, { headers: { Authorization: "Bearer " + token } })
  },
  async login(data: LoginInput): Promise<IAuthResponse> {
    const response = await axiosRequestor.post<IAuthResponse>("/auth/login", data, { timeout: 15000 })
    return response.data
  },

  async resendVerificationEmail(email: string): Promise<IResendVerificationEmailResponse> {
    const response = await axiosRequestor.post<{ data: IResendVerificationEmailResponse }>(
      "/auth/resend-verification",
      { email },
    )
    return response.data.data
  },

  async getCurrentUser(): Promise<IUserResponse> {
    const response = await axiosRequestor.get<IUserResponse>("/users")
    return response.data
  },
}
