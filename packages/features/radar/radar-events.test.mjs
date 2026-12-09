import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { test } from "node:test"
import { isRadarEventExpired, isRadarEventInProgress } from "../events/radar-event-status.ts"

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(
      specifier.endsWith("/calculate-bearing") ||
      specifier.endsWith("/event-location") ||
      specifier.endsWith("/radar-event-status")
        ? `${specifier}.ts`
        : specifier,
      context,
    )
  },
})
const { EVENT_MARKER_SIZE, projectRadarEvents } = await import("./event-projection.ts")
const { useRadarStore } = await import("./use-radar-store.ts")
hooks.deregister()

const equator = { latitude: 0, longitude: 0 }
const event = (eventId, latitude, longitude, distance) => ({ eventId, latitude, longitude, distance })

test("the radar plots north up using the backend distance and supports zero coordinates", () => {
  const events = [
    event("north", 0.01, 0, 5000),
    event("east", 0, 0.01, 10000),
    event("far", 0, 0.1, 10001),
    event("missing", null, 0, 100),
  ]
  const markers = projectRadarEvents(events, equator, 10000, 400)
  assert.deepEqual(markers.map(({ event }) => event.eventId), ["east", "north"])
  assert.deepEqual(markers[0].position, { x: 370, y: 200 })
  assert.deepEqual(markers[1].position, { x: 200, y: 115 })
})

test("a bearing across the antimeridian follows the short path", () => {
  const [marker] = projectRadarEvents(
    [event("across", 0, -179.99, 2224)],
    { latitude: 0, longitude: 179.99 },
    5000,
    400,
  )
  assert.ok(marker.position.x > 200)
  assert.equal(marker.position.y, 200)
})

test("nearby collisions keep bounded offsets and the same positions on reordered responses", () => {
  const events = [event("b", 0, 0, 0), event("a", 0, 0, 0)]
  const markers = projectRadarEvents(events, equator, 2000, 320)
  assert.deepEqual(projectRadarEvents([...events].reverse(), equator, 2000, 320), markers)

  const [first, second] = markers.map(({ position }) => position)
  assert.ok(Math.hypot(first.x - second.x, first.y - second.y) >= EVENT_MARKER_SIZE)
  for (const { x, y } of [first, second]) {
    assert.ok(Math.hypot(x - 160, y - 160) < 23)
  }
})

test("in-progress events start inclusively and expire at the end, including during a session", () => {
  const start = Date.now() + 60000
  const end = start + 60000
  const scheduled = {
    eventId: "scheduled",
    startDate: new Date(start).toISOString(),
    endDate: new Date(end).toISOString(),
  }
  const legacy = { ...scheduled, eventId: "legacy", endDate: null }
  const expired = { ...scheduled, eventId: "expired", endDate: new Date(0).toISOString() }
  assert.equal(isRadarEventInProgress(scheduled, start - 1), false)
  assert.equal(isRadarEventInProgress(scheduled, start), true)
  assert.equal(isRadarEventInProgress(scheduled, end), false)
  assert.equal(isRadarEventExpired(legacy, start), true)

  const { setNearbyEvents, pruneExpiredEvents, reset } = useRadarStore.getState()
  try {
    setNearbyEvents([expired, scheduled, legacy])
    assert.deepEqual(useRadarStore.getState().nearbyEvents, [scheduled, legacy])
    pruneExpiredEvents(start)
    assert.deepEqual(useRadarStore.getState().nearbyEvents, [scheduled])
    pruneExpiredEvents(end)
    assert.deepEqual(useRadarStore.getState().nearbyEvents, [])
  } finally {
    reset()
  }
})
