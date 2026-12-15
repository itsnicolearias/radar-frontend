import assert from "node:assert/strict"
import { registerHooks } from "node:module"
import { test } from "node:test"
import { canEditOwnEvent, canManageEvent } from "../../features/events/event-source.ts"

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(specifier === "../../features/events/event-source" ? `${specifier}.ts` : specifier, context)
  },
})
const { eventPresentation, safeEventUrl } = await import("./event-presentation.ts")
hooks.deregister()

test("imported events show explicit organizer, localized currency and separate counts", () => {
  const result = eventPresentation({
    sourceType: "official",
    organizerName: "Orquesta de la Ciudad",
    Organizer: { displayName: "Cuenta de importación" },
    currency: "ARS",
    price: 12500.5,
    interestedCount: 18,
    confirmedAttendeesCount: 42,
  })
  assert.equal(result.badge, "Oficial")
  const fields = Object.fromEntries(result.fields.map(({ key, value }) => [key, value]))
  assert.deepEqual(fields, {
    organizer: "Orquesta de la Ciudad",
    price: "ARS\u00a012.500,50",
    interested: "18",
    confirmed: "42",
  })
})

test("missing import data never stands in for an organizer, free entry or attendance", () => {
  const result = eventPresentation({
    sourceType: "external",
    Organizer: { displayName: "Cuenta de importación" },
    ticketUrl: "javascript:alert(1)",
    imageUrl: "https://example.com/poster.png",
    InterestedUsers: [{ userId: "viewer" }],
    interestedCount: null,
  })
  assert.equal(result.badge, "Externo")
  assert.equal(result.imageUrl, undefined)
  assert.deepEqual(result.fields, [])

  const community = eventPresentation({ price: 0, Organizer: { displayName: "Ana" }, InterestedUsers: [] })
  assert.equal(community.badge, "Comunitario")
  assert.deepEqual(community.fields.map(({ value }) => value), ["Ana", "Gratis", "0"])
})

test("source and ticket URLs require absolute HTTPS with no credentials", () => {
  for (const value of ["http://example.com", "//example.com", "https://user@example.com", "https://user:pass@example.com", "https://", "javascript:alert(1)", "https://example.com\\@other.com"]) {
    assert.equal(safeEventUrl(value), undefined)
  }
  assert.deepEqual(safeEventUrl("https://example.com/cartel/@festival"), {
    href: "https://example.com/cartel/@festival",
    hostname: "example.com",
  })
  const result = eventPresentation({ imageAuthorized: true, imageUrl: "https://example.com/cartel.png" })
  assert.equal(result.imageUrl, "https://example.com/cartel.png")
})

test("shows existing approved covers from legacy APIs and respects an explicit rejection", () => {
  const value = {
    sourceType: "official", publicationStatus: "published", lastVerifiedAt: "2026-12-14T15:30:00Z",
    imageUrl: "https://agenda.santafeciudad.gov.ar/uploads/cover.webp",
  }
  assert.equal(eventPresentation(value).imageUrl, value.imageUrl)
  assert.equal(eventPresentation({ ...value, sourceType: "external" }).imageUrl, value.imageUrl)
  assert.equal(eventPresentation({ ...value, lastVerifiedAt: null }).imageUrl, undefined)
  assert.equal(eventPresentation({ ...value, publicationStatus: "draft" }).imageUrl, undefined)
  assert.equal(eventPresentation({ ...value, sourceType: "user" }).imageUrl, undefined)
  assert.equal(eventPresentation({ ...value, imageAuthorized: false }).imageUrl, undefined)
  assert.equal(eventPresentation({ ...value, imageUrl: null }).imageUrl, undefined)
})

test("events returned by the API with sourceType user are editable by their owner", () => {
  const event = { userId: "owner", sourceType: "user" }
  assert.equal(canEditOwnEvent(event, "owner"), true)
  assert.equal(canEditOwnEvent(event, "other"), false)
  assert.equal(canEditOwnEvent({ ...event, canEdit: false }, "owner"), false)
  assert.equal(eventPresentation(event).badge, "Comunitario")
})

test("legacy owners retain permissions and imports require an explicit permission for each action", () => {
  const community = { userId: "owner" }
  const imported = { ...community, sourceType: "external", canEdit: true }
  assert.equal(canManageEvent(community, "owner", "canDelete"), true)
  assert.equal(canManageEvent(community, "other", "canEdit"), false)
  assert.equal(canManageEvent({ ...community, canDelete: false }, "owner", "canDelete"), false)
  assert.equal(canManageEvent({ ...community, sourceName: "Cartelera" }, "owner", "canDelete"), false)
  assert.equal(canManageEvent(imported, "moderator", "canEdit"), true)
  assert.equal(canEditOwnEvent(imported, "moderator"), false)
  assert.equal(canEditOwnEvent(imported, "owner"), true)
  assert.equal(canManageEvent(imported, "owner", "canDelete"), false)
  assert.equal(canManageEvent(imported, undefined, "canEdit"), false)
})
