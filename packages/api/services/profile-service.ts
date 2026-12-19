import { axiosRequestor } from "../../../lib/api/axios-client"
import type { IProfile, IProfileResponse, IDeleteProfileResponse, UpdateProfileApi, UpdateProfileResponse } from "@radar/types"

interface NicknameRequest {
  token: string
  signal: AbortSignal
}

function updateMyProfile(data: { User: { displayName: string } }, request: NicknameRequest): Promise<UpdateProfileResponse>
function updateMyProfile(data: { Profile: { photoUrl: string | null }; User?: never }): Promise<void>
function updateMyProfile(data: Partial<UpdateProfileApi>): Promise<UpdateProfileResponse>
async function updateMyProfile(data: Partial<UpdateProfileApi>, request?: NicknameRequest): Promise<UpdateProfileResponse | void> {
  if (
    data.Profile &&
    Object.keys(data).length === 1 &&
    Object.keys(data.Profile).length === 1 &&
    "photoUrl" in data.Profile
  ) {
    return
  }

  const response = await axiosRequestor.patch<UpdateProfileResponse>("/profile", data, request && {
    headers: { Authorization: `Bearer ${request.token}` },
    signal: request.signal,
    timeout: 15000,
  })
  return response.data
}

export const profileService = {
  async getMyProfile(sessionToken?: string, signal?: AbortSignal): Promise<IProfileResponse> {
    const response = await axiosRequestor.get("/profile", sessionToken ? {
      headers: { Authorization: `Bearer ${sessionToken}` },
      signal,
      timeout: 15000,
    } : undefined)
    return response.data.data
  },

  async createMyProfile(data: IProfile): Promise<IProfileResponse> {
    const response = await axiosRequestor.post<IProfileResponse>("/profile", data)
    return response.data
  },

  updateMyProfile,

  async deleteMyProfile(): Promise<IDeleteProfileResponse> {
    const response = await axiosRequestor.delete<IDeleteProfileResponse>("/profile")
    return response.data
  },
}
