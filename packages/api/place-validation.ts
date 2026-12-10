import { z } from "zod"

const locationText = (maximum: number, error: string) =>
  z.string({ error }).trim().min(1, error).max(maximum, error).regex(/^[^\p{Cc}]+$/u, error)

export const addressSchema = locationText(150, "invalidAddress")
export const localitySchema = locationText(100, "invalidLocality")
export const venueNameSchema = locationText(150, "invalidVenue").nullable()
export const countryCodeSchema = z.string({ error: "invalidCountry" }).trim().regex(/^[A-Z]{2}$/, "invalidCountry")
export const placeIdSchema = z.string().min(1).max(512).regex(/^[a-z][a-z0-9-]*:[A-Za-z0-9_:-]+$/)

export const timezoneSchema = z.string({ error: "invalidTimezone" }).trim().max(100, "invalidTimezone").refine((value) => {
  if (!/^[A-Za-z][A-Za-z0-9_+-]*(\/[A-Za-z0-9_+-]+)*$/.test(value)) return false
  try {
    new Intl.DateTimeFormat("en", { timeZone: value })
    return true
  } catch {
    return false
  }
}, "invalidTimezone")

export const placeSearchSchema = z.object({
  address: addressSchema,
  city: localitySchema,
  province: localitySchema,
  countryCode: countryCodeSchema.optional(),
  kind: z.enum(["address", "venue"]).optional(),
})

export const locationCoordinates = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
})

export const eventCoordinates = locationCoordinates.refine(
  ({ latitude, longitude }) => Math.round(latitude * 1e7) !== 0 || Math.round(longitude * 1e7) !== 0,
  "invalidCoordinates",
)

export const geocodedLocationSchema = z.object({
  locationSource: z.literal("geocoded"),
  locationConfirmed: z.literal(true),
  placeId: placeIdSchema,
  confirmedCoordinates: eventCoordinates,
})

export const manualLocationSchema = eventCoordinates.safeExtend({
  locationSource: z.literal("manual"),
  locationConfirmed: z.literal(true),
  location: addressSchema,
  city: localitySchema,
  province: localitySchema,
  countryCode: countryCodeSchema,
  timezone: timezoneSchema,
})
