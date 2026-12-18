import assert from "node:assert/strict"
import "./resolve-shared.mjs"

// Exercise the real shared services with Expo configuration. Never target an external host.
delete process.env.NEXT_PUBLIC_API_URL
process.env.EXPO_PUBLIC_API_URL = "http://127.0.0.1:3211/api"
const password = process.env.RADAR_FIXTURE_PASSWORD
assert.ok(password)
const { axiosRequestor } = await import("../lib/api/axios-client.ts")
const { authService } = await import("../packages/api/auth-service.ts")
const { userService } = await import("../packages/api/services/user-service.ts")
const { eventService } = await import("../packages/api/services/event-service.ts")
const { radarService } = await import("../packages/api/services/radar-service.ts")
const { eventSchema } = await import("../packages/api/validations.ts")
const { collect } = await import("../packages/features/radar/scan.ts")
const center = { latitude: -31.623, longitude: -60.677 }
const at = (hours) => new Date(Date.now() + hours * 3600000).toISOString()
const login = async (name) =>
  (await authService.login({ email: name + "@example.test", password })).data.token
function use(token) {
  if (token) axiosRequestor.defaults.headers.common.Authorization = "Bearer " + token
  else delete axiosRequestor.defaults.headers.common.Authorization
}
const denied = (status, code) => (error) =>
  error.response?.status === status && (!code || error.response?.data?.code === code)
async function verify() {
  const sol = await login("sol"),
    luna = await login("luna"),
    mar = await login("mar")
  const guest = await eventService.getAllEvents({ city: "Santa Fe", limit: 3, page: 1 })
  assert.equal(guest.count, 50)
  assert.equal(guest.rows[0].spotsLeft, 1)
  assert.equal(guest.rows[0].myParticipation, undefined)
  assert.doesNotMatch(JSON.stringify(guest), /whatsappGroupUrl|chat\.whatsapp\.com|InterestedUsers|userId/)
  use("invalid")
  await assert.rejects(eventService.getEventById(guest.rows[0].eventId), denied(401))
  use(mar)
  const plan = eventSchema.parse({
    ...center,
    location: "Paseo público",
    locationConfirmed: true,
    locationSource: "manual",
    timezone: "America/Argentina/Buenos_Aires",
    city: "Santa Fe",
    province: "Santa Fe",
    countryCode: "AR",
    title: "Bici de prueba",
    eventType: "plan",
    isPublic: true,
    maxAttendees: 2,
    startDate: at(1),
    endDate: at(2),
  })
  const created = await eventService.createEvent(plan)
  const id = created.eventId
  try {
    assert.equal(created.myParticipation, "organizer")
    assert.equal(created.hasWhatsAppGroup, false)
    await assert.rejects(eventService.createEvent(plan), denied(409, "ACTIVE_PLAN_LIMIT"))
    const updated = await eventService.updateEvent(id, {
      whatsappGroupUrl: "https://chat.whatsapp.com/" + "X".repeat(22),
    })
    assert.equal(updated.hasWhatsAppGroup, true)
    assert.equal(updated.whatsappGroupUrl, undefined)
    use(luna)
    await assert.rejects(
      eventService.openGroup(id, () => assert.fail()),
      denied(403),
    )
    await assert.rejects(eventService.participants(id), denied(403))
    assert.equal((await eventService.participation(id, true)).availability, "full")
    assert.equal((await eventService.participation(id, true)).participantCount, 2)
    assert.equal((await eventService.participants(id)).length, 2)
    let opened = false
    await eventService.openGroup(id, () => {
      opened = true
    })
    assert.ok(opened)
    use(mar)
    assert.equal((await eventService.updateEvent(id, { whatsappGroupUrl: null })).hasWhatsAppGroup, false)
  } finally {
    use(mar)
    await eventService.cancel(id)
  }
  use(luna)
  await assert.rejects(eventService.getEventById(id), denied(404))
  console.log("Shared API: access, free limit, plan, invitation and cancellation OK")
  for (const [token, latitude] of [
    [mar, -31.621],
    [luna, -31.622],
    [sol, -31.623],
  ]) {
    use(token)
    const updated = await userService.updateLocation({ ...center, latitude, activateRadar: true })
    assert.equal(updated.isVisible, true)
    assert.equal(updated.invisibleMode, false)
  }
  const data = await radarService.getNearby(center.latitude, center.longitude, 10000, sol)
  assert.doesNotMatch(JSON.stringify([data.users, data.signals]), /latitude|longitude|"distance":/i)
  assert.equal(data.users.length, 2)
  assert.ok(data.users.every((user) => !("expiresAt" in user)))
  assert.equal(data.signals.length, 1)
  const markers = collect(
    data.users,
    new Map(data.signals.map((s) => [s.senderId, s])),
    data.events,
    center,
    10000,
    null,
    "all",
    Date.now(),
  )
  assert.deepEqual(
    markers.map((m) => m.order),
    Array.from({ length: 27 }, (_, i) => i + 1),
  )
  await authService.logout(mar)
  const after = await radarService.getNearby(center.latitude, center.longitude, 10000, sol)
  assert.equal(after.users.length, 2)
  use(luna)
  await userService.toggleVisibility({ isVisible: false })
  use(sol)
  const hidden = await radarService.getNearby(center.latitude, center.longitude, 10000, sol)
  assert.equal(hidden.users.length, 1)
  assert.equal(hidden.events.length, 25)
  use(luna)
  await userService.toggleVisibility({ isVisible: true })
  for (const token of [luna, sol]) {
    use(token)
    await authService.logout(token)
  }
  console.log("Shared API: ranking, persistent visibility, invisible mode and logout OK")
}
verify().catch((err) => {
  if (!err.isAxiosError) throw err
  console.error("Unexpected API response", err.config.method, err.response?.status, err.response?.data?.code)
  process.exitCode = 1
})
