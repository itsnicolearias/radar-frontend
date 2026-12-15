import test from "node:test"
import assert from "node:assert/strict"
import "./resolve-shared.mjs"

const { dateRange, ended, when, publicShare, destination, failure } = await import(
  "../packages/features/events/agenda.ts"
)
const { collect, place, pageSize } = await import("../packages/features/radar/scan.ts")
const { normalizeInterests, interestLabel } = await import("../packages/features/auth/interests.ts")
const { eventSchema, groupInvitation } = await import("../packages/api/validations.ts")
const { sanitizeLocation } = await import("../packages/features/radar/proximity.ts")
const { canManageEvent } = await import("../packages/features/events/event-source.ts")
const { safeEventUrl } = await import("../packages/ui/events/event-presentation.ts")

const event = {
  isPublic: true,
  eventId: "abc-1",
  publicationStatus: "published",
  title: "Taller",
  startDate: "2099-05-09T15:00:00Z",
  endDate: "2099-05-09T18:00:00Z",
  locationSource: "manual",
  locationConfirmed: true,
  location: "Plaza del centro",
  latitude: -31.61,
  longitude: -60.7,
  city: "Santa Fe",
  province: "Santa Fe",
  countryCode: "AR",
  timezone: "America/Argentina/Buenos_Aires",
}
const invite = "https://chat.whatsapp.com/" + "A".repeat(22)
const plan = { ...event, eventType: "plan", maxAttendees: 2, whatsappGroupUrl: invite }

test("Santa Fe local dates, Sunday and recurrence", () => {
  const now = new Date("2026-12-14T01:00:00Z")
  assert.deepEqual(dateRange("today", now), { day: "2026-12-13" })
  assert.deepEqual(dateRange("tomorrow", now), { day: "2026-12-14" })
  assert.deepEqual(dateRange("weekend", now), { from: "2026-12-13", to: "2026-12-13" })
  assert.deepEqual(dateRange("weekend", new Date("2026-12-14T12:00Z")), {
    from: "2026-12-19",
    to: "2026-12-20",
  })
  const repeated = {
    ...event,
    scheduleType: "specific",
    schedule: {
      sessions: [
        { startsAt: event.startDate, endsAt: event.endDate },
        { startsAt: "2020-05-03T00:00Z", endsAt: "2020-05-04T00:00Z" },
      ],
    },
  }
  assert.equal(ended(repeated, +now), false)
  assert.equal(when(repeated, "en", +now), when(event, "en", +now))
  assert.equal(ended(repeated, Date.parse(event.endDate)), true)
  assert.match(when({ ...event, scheduleType: "unknown" }, "es"), /confirmar/)
})
test("plan capacity, ordering, invitation and permissions", () => {
  eventSchema.parse(plan)
  eventSchema.parse(event)
  for (const patch of [
    { eventType: "event" },
    { maxAttendees: 1 },
    { maxAttendees: 2.1 },
    { maxAttendees: undefined },
    { endDate: event.startDate },
  ])
    assert.equal(eventSchema.safeParse({ ...plan, ...patch }).success, false)
  for (const link of [
    invite + "?redirect=a",
    invite + "#a",
    invite.replace("https", "http"),
    invite.replace("chat", "me@chat"),
    invite.replace(".com/", ".com.example.org/"),
    invite + "/extra",
  ])
    assert.equal(groupInvitation.safeParse(link).success, false)
  assert.equal(safeEventUrl(invite), undefined)
  assert.equal(canManageEvent({ ...event, sourceType: "official", canDelete: true }, "a", "canDelete"), false)
  assert.equal(canManageEvent({ ...plan, myParticipation: "joined", canEdit: true }, "a", "canEdit"), false)
  assert.equal(canManageEvent({ ...plan, myParticipation: "organizer" }, "a", "canEdit"), true)
  assert.equal(failure({ response: { status: 409, data: { code: "PLAN_FULL" } } }, false), "Completo")
})
test("share and login never reuse arbitrary destinations or private fields", () => {
  const share = publicShare(plan, "en")
  assert.match(share.url, /\/en\/events\/abc-1$/)
  assert.doesNotMatch(JSON.stringify(share), /whatsapp|31.61|60.7|token/i)
  for (const patch of [
    { isPublic: false },
    { publicationStatus: "draft" },
    { publicationStatus: "cancelled" },
    { eventId: "../x" },
  ])
    assert.equal(publicShare({ ...plan, ...patch }, "es"), undefined)
  for (const path of [
    "//evil.example",
    "https://evil.example",
    "/events/..",
    "/events/%2F",
    "/events/x?token=x",
    null,
  ])
    assert.equal(destination(path), "/radar")
  for (const path of ["/events/outside", "/events/create?type=plan"]) assert.equal(destination(path), path)
})
test("nested personal coordinates and restricted data are removed, public venues remain", () => {
  const data = {
    ...plan,
    Organizer: { userId: "u", distance: 17, latitude: 33, lastLongitude: 42, sector: "NE" },
    other: [{ signalId: "x", distanceBand: { min: 1, max: 2 }, coordinates: [1, 2] }],
  }
  sanitizeLocation(data)
  assert.equal(data.latitude, plan.latitude)
  assert.equal(data.whatsappGroupUrl, undefined)
  assert.deepEqual(data.Organizer, { userId: "u", distanceBand: { min: 0, max: 50 } })
  assert.deepEqual(data.other, [{ signalId: "x" }])
})
test("stable interest IDs survive language changes and keep unknown values", () => {
  const normalized = normalizeInterests(["Música", "Music", "music", "Cafe", "Origami"])
  assert.deepEqual(normalized, ["music", "coffee", "Origami"])
  assert.deepEqual(
    normalized.map((id) => interestLabel(id, true)),
    ["Music", "Coffee", "Origami"],
  )
})
const origin = { latitude: 0, longitude: 0 }
const now = Date.parse(event.startDate)
test("one projection for 27 mixed markers, ranking, limits and signal overlay", () => {
  assert.deepEqual([320, 339, 340, 360, 389, 390, 430].map(pageSize), [8, 8, 10, 10, 10, 12, 12])
  const users = Array.from({ length: 18 }, (_, i) => ({
    userId: String(i),
    rank: i * 2,
    distanceBand: { min: i * 100, max: i * 100 + 100 },
  }))
  const signals = new Map([["2", { senderId: "2", signalId: "s" }]])
  const events = users.slice(0, 9).map((u, i) => ({
    ...event,
    eventId: u.userId,
    rank: i * 2 + 1,
    distance: i * 100 + 60,
    eventType: i % 2 ? "event" : "plan",
  }))
  const all = collect(
    [...users, users[0]],
    signals,
    [...events, { ...event, isPublic: false, distance: 8 }],
    origin,
    5000,
    "self",
    "all",
    now,
  )
  assert.equal(all.length, 27)
  assert.equal(new Set(all.map((m) => m.id)).size, 27)
  assert.equal(all[4].signal.signalId, "s")
  assert.deepEqual(
    [0, 10, 20].map((start) => all.slice(start, start + pageSize(360)).length),
    [10, 10, 7],
  )
  assert.deepEqual(
    ["signals", "event", "plan"].map(
      (filter) => collect(users, signals, events, origin, 5000, "self", filter, now).length,
    ),
    [1, 4, 5],
  )
  assert.equal(collect([], signals, events, origin, 5000, "self", "all", now - 86400001).length, 0)
})
test("cardinal directions and collisions preserve radius, controls and clusters", () => {
  const directions = [
    [1, 0],
    [0, 1],
    [-1, 0],
    [0, -1],
  ]
  const points = directions.map(([latitude, longitude], i) => ({
    ...event,
    latitude,
    longitude,
    eventId: String(i),
    distance: 500,
  }))
  const markers = collect([], new Map(), points, origin, 1000, "self", "all", now)
  assert.deepEqual(
    markers.map((m) => [Math.round(Math.sin(m.angle)) || 0, Math.round(-Math.cos(m.angle)) || 0]),
    [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0],
    ],
  )
  const groups = place(
    Array.from({ length: 12 }, () => ({ ...markers[0], distance: 0 })),
    390,
    1000,
  )
  assert.ok(groups.length < 12)
  assert.equal(groups.flatMap((g) => g.items).length, 12)
  for (const [i, { position: p }] of groups.entries()) {
    assert.ok(Math.abs(Math.hypot(p.x - 195, p.y - 195) - 74) < 1e-5)
    assert.ok(Math.hypot(p.x - 326, p.y - 52) >= 80)
    for (const { position: q } of groups.slice(i + 1)) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 60)
  }
})

test("refreshProfile synchronizes onboarding and ignores a previous session's late reply", async (t) => {
  const { useAuthStore } = await import("../packages/features/auth/use-auth-store.ts")
  const { profileService } = await import("@radar/api")
  const original = useAuthStore.getState()
  t.after(() => useAuthStore.setState(original, true))
  const initial = { userId: "first", displayName: null, onboardingCompletedAt: null, isVerified: true }
  useAuthStore.setState({ token: "session-a", user: initial })
  const updated = {
    User: { userId: "first", displayName: "Sol", onboardingCompletedAt: "2026-01-01T12:00:00Z", invisibleMode: true },
  }
  const getProfile = t.mock.method(profileService, "getMyProfile", async () => updated)
  await useAuthStore.getState().refreshProfile()
  const state = useAuthStore.getState()
  assert.deepEqual(state.user, { ...initial, ...updated.User })
  assert.equal(state.profile, updated)
  assert.equal(state.isVisible, false)

  const pending = Promise.withResolvers()
  const started = Promise.withResolvers()
  getProfile.mock.mockImplementation(() => {
    started.resolve()
    return pending.promise
  })
  const refresh = state.refreshProfile()
  await started.promise
  useAuthStore.setState({ token: "session-b", user: { userId: "second" }, profile: null, isVisible: true })
  const second = useAuthStore.getState()
  pending.resolve(updated)
  await refresh
  assert.equal(useAuthStore.getState(), second)
})

test("cover uploads preserve plan fields and support a cover-only update", async (t) => {
  const { eventService } = await import("../packages/api/services/event-service.ts")
  const { axiosRequestor } = await import("../lib/api/axios-client.ts")
  const create = t.mock.method(axiosRequestor, "postForm", async () => ({ data: plan }))
  const update = t.mock.method(axiosRequestor, "putForm", async () => ({ data: plan }))
  const cover = new File(["fixture"], "cover.jpg", { type: "image/jpeg" })
  const fields = { eventType: "plan", maxAttendees: 3, title: "Mates" }
  await eventService.createEvent(fields, cover)
  await eventService.updateEvent(plan.eventId, {}, cover)
  for (const [request, path, payload] of [[create, "/events", fields], [update, "/events/" + plan.eventId, {}]]) {
    const [url, form] = request.mock.calls[0].arguments
    assert.equal(url, path)
    assert.deepEqual(JSON.parse(form.get("event")), payload)
    assert.equal(form.get("image").name, cover.name)
  }
})
