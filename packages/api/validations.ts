import { z } from "zod"
import { geocodedLocationSchema, manualLocationSchema, venueNameSchema } from "./place-validation"

export const registerSchema = z
  .object({
    firstName: z.string().min(2, "El nombre debe tener al menos 2 caracteres"),
    lastName: z.string().min(2, "El apellido debe tener al menos 2 caracteres"),
    email: z.string().email("Email inválido"),
    password: z.string().min(8, "La contraseña debe tener al menos 8 caracteres"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Las contraseñas no coinciden",
    path: ["confirmPassword"],
  })

export const loginSchema = z.object({
  email: z.string().email("Email inválido"),
  password: z.string().min(1, "La contraseña es requerida"),
})

export const profileSchema = z.object({
  bio: z.string().max(500, "La biografía no puede exceder 500 caracteres").optional(),
  age: z.number().min(18, "Debes ser mayor de 18 años").max(120).optional(),
  country: z.string().optional(),
  province: z.string().optional(),
  photoUrl: z.string().url("URL inválida").optional(),
  interests: z.array(z.string()).optional(),
  showAge: z.boolean().default(false),
  showLocation: z.boolean().default(true),
  distanceRadius: z.number().min(100).max(10000).default(1000),
})

export type RegisterInput = z.infer<typeof registerSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type ProfileInput = z.infer<typeof profileSchema>

const eventFields = z.object({
  title: z.string().trim().min(1, "invalidTitle").max(100, "invalidTitle"),
  description: z.string().optional(),
  category: z.string().trim().max(255, "invalidCategory").optional(),
  startDate: z.iso.datetime({ offset: true, error: "invalidDate" }),
  endDate: z.iso.datetime({ offset: true, error: "invalidDate" }),
  isPublic: z.boolean().optional(),
  maxAttendees: z.number({ error: "invalidCapacity" }).int("invalidCapacity")
    .min(-2147483648, "invalidCapacity").max(2147483647, "invalidCapacity").optional(),
  price: z.number({ error: "invalidPrice" }).min(-99999999.99, "invalidPrice").max(99999999.99, "invalidPrice").optional(),
  venueName: venueNameSchema.optional(),
})

const eventLocation = z.discriminatedUnion("locationSource", [geocodedLocationSchema, manualLocationSchema])
const locationKeys = [...Object.keys(geocodedLocationSchema.shape), ...Object.keys(manualLocationSchema.shape), "geocodingProvider"]

export const eventUpdateSchema = z.union([
  z.intersection(eventFields.partial(), eventLocation),
  eventFields.partial().safeExtend(Object.fromEntries(locationKeys.map((key) => [key, z.never().optional()]))),
])

const dateFields = eventFields.pick({ startDate: true, endDate: true })

const datedEvent = eventFields
  .refine(({ startDate, endDate }) => Date.parse(endDate) > Date.parse(startDate), {
    message: "invalidEndDate",
    path: ["endDate"],
    when: ({ value }) => dateFields.safeParse(value).success,
  })
  .refine(({ endDate }) => Date.parse(endDate) > Date.now(), {
    message: "pastEndDate",
    path: ["endDate"],
    when: ({ value }) => dateFields.pick({ endDate: true }).safeParse(value).success,
  })

export const eventSchema = z.intersection(datedEvent, eventLocation)

export type EventInput = z.infer<typeof eventSchema>
