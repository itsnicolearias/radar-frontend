import { z } from "zod"
import type { EventPlaceSearch, PlaceCoordinates } from "@radar/types"
import { axiosRequestor } from "../../../lib/api/axios-client"
import { addressSchema, countryCodeSchema, eventCoordinates, localitySchema, placeIdSchema, timezoneSchema } from "../place-validation"

const place = eventCoordinates.safeExtend({
  location: addressSchema,
  venueName: z.string().optional(),
  city: localitySchema,
  province: localitySchema,
  countryCode: countryCodeSchema,
  placeId: placeIdSchema,
  geocodingProvider: z.string().min(1),
  timezone: timezoneSchema,
  precision: z.enum(["approximate", "exact"]),
})
const searchResponse = z.object({
  status: z.enum(["confirmation_required", "ambiguous", "manual_required"]),
  results: z.array(place),
})
const reverseResponse = eventCoordinates.safeExtend({ suggestion: place.nullable() })

async function findPlaces(endpoint: "search" | "autocomplete", params: EventPlaceSearch, signal: AbortSignal) {
  const { data } = await axiosRequestor.get<unknown>(`/places/${endpoint}`, { params, signal })
  return searchResponse.parse(data)
}

export const placeService = {
  search: (params: EventPlaceSearch, signal: AbortSignal) => findPlaces("search", params, signal),
  autocomplete: (params: EventPlaceSearch, signal: AbortSignal) => findPlaces("autocomplete", params, signal),
  async resolve(placeId: string, signal: AbortSignal) {
    const { data } = await axiosRequestor.get<unknown>("/places/resolve", { params: { placeId }, signal })
    return place.parse(data)
  },
  async reverse(pin: PlaceCoordinates, signal: AbortSignal) {
    const decimal = (value: number) => value.toLocaleString("en-US", { useGrouping: false, maximumFractionDigits: 20 })
    const { data } = await axiosRequestor.get<unknown>("/places/reverse", {
      params: { latitude: decimal(pin.latitude), longitude: decimal(pin.longitude) },
      signal,
    })
    return reverseResponse.parse(data)
  },
}

export function placeErrorStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } } | null)?.response?.status
}

export function placeRetryTime(error: unknown) {
  const header = (error as { response?: { headers?: Record<string, string> } } | null)?.response?.headers?.["retry-after"]
  const now = Date.now()
  if (!header) return now + 60_000
  const until = /^\d+$/.test(header) ? now + Number(header) * 1000 : Date.parse(header)
  return Number.isFinite(until) ? Math.max(now, until) : now + 60_000
}
