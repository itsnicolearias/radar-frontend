import assert from "node:assert/strict"
import { test } from "node:test"
import { registerHooks } from "node:module"
import { eventTimezone, formatEventDate, parseEventDate } from "./event-dates.ts"
import { eventMapTiles, hasCoordinates, parseCoordinates } from "./event-location.ts"
import { useEventsStore } from "./use-events-store.ts"

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === "./place-validation" ? "./place-validation.ts" : specifier, context)
  },
})
const { eventSchema, eventUpdateSchema } = await import("../../api/validations.ts")
hooks.deregister()

test("event times round-trip in the venue's time zone across multiple days", () => {
  const timezone = eventTimezone("America/Argentina/Cordoba")
  assert.equal(parseEventDate("2029-12-12T19:00", timezone)?.toISOString(), "2029-12-12T22:00:00.000Z")
  assert.equal(formatEventDate(new Date("2029-12-15T02:30:00Z"), timezone), "2029-12-14T23:30")
  assert.equal(eventTimezone("invalid/timezone"), undefined)
})

test("event date parsing rejects invalid dates and spring-forward gaps", () => {
  assert.equal(parseEventDate("2029-02-30T19:00"), undefined)
  assert.equal(parseEventDate("2026-03-08T02:30", "America/New_York"), undefined)
  assert.equal(parseEventDate("2026-11-01T01:30", "America/New_York")?.toISOString(), "2026-11-01T05:30:00.000Z")
})

test("a new event accepts a range of several days and an explicit private flag", () => {
  const start = Date.now() - 86_400_000
  const payload = {
    title: "Festival",
    locationSource: "manual",
    locationConfirmed: true,
    location: "Santa Fe",
    latitude: -31.61,
    longitude: -60.70,
    city: "Santa Fe",
    province: "Santa Fe",
    countryCode: "AR",
    timezone: "America/Argentina/Buenos_Aires",
    startDate: new Date(start).toISOString(),
    endDate: new Date(start + 3 * 86_400_000).toISOString(),
    isPublic: false,
    category: "música",
  }
  assert.equal(eventSchema.parse(payload).isPublic, false)
  assert.equal(eventSchema.safeParse({ ...payload, endDate: payload.startDate }).success, false)
  assert.equal(eventSchema.safeParse({ ...payload, latitude: undefined }).success, false)
  assert.equal(eventSchema.safeParse({ ...payload, latitude: 0, longitude: 0 }).success, false)
  assert.equal(eventSchema.safeParse({ ...payload, timezone: "invalid/timezone" }).success, false)
  assert.deepEqual(eventUpdateSchema.parse({ title: "Nuevo nombre" }), { title: "Nuevo nombre" })
  assert.equal(eventUpdateSchema.safeParse({ location: "Santa Fe" }).success, false)
  const geocoded = {
    locationSource: "geocoded",
    locationConfirmed: true,
    placeId: "geoapify:1234",
    confirmedCoordinates: { latitude: -31.61, longitude: -60.7 },
  }
  assert.deepEqual(eventUpdateSchema.parse(geocoded), geocoded)
  assert.equal(eventUpdateSchema.safeParse({ ...geocoded, confirmedCoordinates: undefined }).success, false)
})

test("map tiles wrap at the antimeridian and zero is a valid single coordinate", () => {
  assert.equal(hasCoordinates({ latitude: 0, longitude: -60 }), true)
  assert.equal(hasCoordinates({ latitude: null, longitude: -60 }), false)
  const tiles = eventMapTiles({ latitude: 0, longitude: 180 })
  assert.equal(tiles.filter(({ center }) => center).length, 1)
  assert.ok(tiles.some(({ url }) => url.includes("/15/0/")))
})

test("saved locations accept backend decimals and reject missing or out-of-range coordinates", () => {
  assert.deepEqual(parseCoordinates("0.0000000", "-60.7000000"), { latitude: 0, longitude: -60.7 })
  assert.equal(parseCoordinates("", -60.7), null)
  assert.equal(parseCoordinates(null, -60.7), null)
  assert.equal(parseCoordinates(-31.61, "-181"), null)
})

test("refreshing events updates the saved edit cache, even after the event goes off-page", () => {
  const { reset, saveOwnedEvent, setEvents } = useEventsStore.getState()
  const saved = {
    eventId: "festival",
    userId: "organizer",
    title: "Festival",
    location: "Sede anterior",
    startDate: "2029-12-12T22:00:00Z",
  }
  const refreshed = {
    ...saved,
    title: "Festival de verano",
    location: "Sede nueva",
    startDate: "2029-12-13T22:00:00Z",
  }
  const page = { count: 2, viewerId: saved.userId }
  reset()
  try {
    saveOwnedEvent(saved)
    setEvents([refreshed], page)
    assert.deepEqual(useEventsStore.getState().myEvents, [refreshed])
    assert.deepEqual(useEventsStore.getState().events, [refreshed])

    setEvents([], page)
    assert.deepEqual(useEventsStore.getState().events, [refreshed])
  } finally {
    reset()
  }
})

test("toggling interest updates the aggregate count in both event lists", () => {
  const { reset, setEvents, setMyEvents, toggleInterest } = useEventsStore.getState()
  const event = { eventId: "festival", attendeesCount: 5, interestedCount: 5, confirmedAttendeesCount: 12, InterestedUsers: [] }
  reset()
  try {
    setEvents([event])
    setMyEvents([event])
    toggleInterest(event.eventId, "viewer")
    for (const list of [useEventsStore.getState().events, useEventsStore.getState().myEvents]) {
      assert.equal(list[0].attendeesCount, 6)
      assert.equal(list[0].interestedCount, 6)
      assert.equal(list[0].confirmedAttendeesCount, 12)
      assert.deepEqual(list[0].InterestedUsers, [{ userId: "viewer" }])
    }

    toggleInterest(event.eventId, "viewer")
    for (const list of [useEventsStore.getState().events, useEventsStore.getState().myEvents]) {
      assert.equal(list[0].attendeesCount, 5)
      assert.equal(list[0].interestedCount, 5)
      assert.equal(list[0].confirmedAttendeesCount, 12)
      assert.deepEqual(list[0].InterestedUsers, [])
    }
  } finally {
    reset()
  }
})
