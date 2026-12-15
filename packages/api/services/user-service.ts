import { axiosRequestor } from "../../../lib/api/axios-client"
import type {
  IUpdateLocationResponse,
  IToggleVisibilityResponse,
  IUpdateUserResponse,
  IUser,
  IUserProfilePreview,
  IUserResponse,
  IUserSearchResponse,
} from "@radar/types"

export interface UpdateLocationInput {
  latitude: number
  longitude: number
}

export interface ToggleVisibilityInput {
  isVisible: boolean
}

export const userService = {
  async completeOnboarding() {
    await axiosRequestor.patch("/users/onboarding/complete")
  },
  async clearPresence(token: string) {
    await axiosRequestor.delete("/users/location", { headers: { Authorization: "Bearer " + token } })
  },
  async getSelf(): Promise<IUserResponse> {
    const { data } = await axiosRequestor.get<{ data: IUserResponse }>("/users")
    return data.data
  },

  async completeRadarInvite(): Promise<void> {
    await axiosRequestor.patch("/users/radar-invite/complete")
  },

  async search(q: string, page: number, signal: AbortSignal): Promise<IUserSearchResponse> {
    const { data } = await axiosRequestor.get<{ data: IUserSearchResponse }>("/users/search", {
      params: { q, page },
      signal,
    })
    return data.data
  },

  async getContext(userId: string, signal?: AbortSignal): Promise<IUserProfilePreview> {
    const { data } = await axiosRequestor.get<{ data: IUserProfilePreview }>(
      `/users/${encodeURIComponent(userId)}/context`,
      { signal },
    )
    return data.data
  },

  async updateUser(data: IUser): Promise<IUpdateUserResponse> {
    const response = await axiosRequestor.patch("/users", data)
    return response.data.data
  },

  async updateLocation(data: UpdateLocationInput): Promise<IUpdateLocationResponse> {
    const response = await axiosRequestor.patch("/users/location", data)
    return response.data.data
  },

  async toggleVisibility(data: ToggleVisibilityInput): Promise<IToggleVisibilityResponse> {
    const response = await axiosRequestor.patch("/users/visibility", data)
    return response.data.data
  },
}
