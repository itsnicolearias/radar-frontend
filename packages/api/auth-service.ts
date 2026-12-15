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

export const authService = {
  async forgotPassword(email: string) {
    await axiosRequestor.post("/auth/forgot-password", { email })
  },
  async resetPassword(token: string, password: string) {
    await axiosRequestor.post("/auth/reset-password", { token, newPassword: password })
  },
  async register(data: RegisterInput): Promise<IAuthResponse> {
    const response = await axiosRequestor.post<IAuthResponse>("/auth/register", data)
    return response.data
  },

  async logout(token: string) {
    await axiosRequestor.post("/auth/logout", {}, { headers: { Authorization: "Bearer " + token } })
  },
  async login(data: LoginInput): Promise<IAuthResponse> {
    const response = await axiosRequestor.post<IAuthResponse>("/auth/login", data)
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
