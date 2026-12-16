import { isAxiosError } from "axios"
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

const googleChallenge = z.discriminatedUnion("code", [
  z.object({ code: z.literal("GOOGLE_LINK_REQUIRED"), email: z.string().email() }),
  z.object({
    code: z.literal("GOOGLE_REGISTRATION_REQUIRED"),
    missingFields: z.array(z.enum(["firstName", "lastName"])).default([]),
  }),
])

export type GoogleChallenge = z.infer<typeof googleChallenge>

export interface GoogleLoginInput {
  idToken: string
  language: "es" | "en"
  acceptedTerms: boolean
  firstName?: string
  lastName?: string
}

export const authService = {
  async googleLogin(input: GoogleLoginInput): Promise<IAuthResponse | GoogleChallenge> {
    try {
      const response = await axiosRequestor.post<IAuthResponse>("/auth/google", input, { timeout: 15000 })
      return response.data
    } catch (error) {
      if (isAxiosError(error) && [409, 428].includes(error.response?.status ?? 0)) {
        const challenge = googleChallenge.safeParse(error.response?.data)
        if (challenge.success) return challenge.data
      }
      throw error
    }
  },

  async linkGoogle(idToken: string, radarToken: string): Promise<IAuthResponse> {
    const response = await axiosRequestor.post<IAuthResponse>("/auth/google/link", { idToken }, {
      headers: { Authorization: `Bearer ${radarToken}` },
      timeout: 15000,
    })
    return response.data
  },

  async register(data: RegisterInput): Promise<IAuthResponse> {
    const response = await axiosRequestor.post<IAuthResponse>("/auth/register", data)
    return response.data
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
