import assert from "node:assert/strict"
import test from "node:test"
import { nickname, validNickname } from "../packages/features/auth/nickname.ts"

process.env.NEXT_PUBLIC_RADAR_VISIBILITY_V1 = "true"
const { canActivate, radarVisible, shouldWelcome, rememberDismissal } = await import("../packages/features/auth/welcome-session.ts")

test("only public handles can be suggested, and trimmed nicknames must fit", () => {
  const account = { firstName: "Private", email: "private@example.test", username: "  luna_24 " }
  assert.equal(nickname(null), "")
  assert.equal(nickname({ ...account, username: null }), "")
  assert.equal(nickname({ ...account, displayName: " " }), "luna_24")
  assert.equal(nickname({ ...account, displayName: " Sol " }), "Sol")
  assert.equal(validNickname("   "), false)
  assert.equal(validNickname(" a "), true)
  assert.equal(validNickname(" " + "🌎".repeat(50) + " "), true)
  assert.equal(validNickname("🌎".repeat(51)), false)
})

test("ask once per session and account, including returning accounts", () => {
  const storage = new Map()
  Object.defineProperty(globalThis, "sessionStorage", {
    configurable: true,
    value: { getItem: key => storage.get(key), setItem: (k,v) => storage.set(k,v), removeItem: k => storage.delete(k) },
  })
  const account = { userId: "one", displayName: " " }
  assert.equal(shouldWelcome({}), false)
  assert.equal(shouldWelcome(account), true)
  assert.equal(shouldWelcome(account, true), true)
  assert.equal(shouldWelcome({ ...account, displayName: " Luna " }), false)
  rememberDismissal("one")
  assert.equal(shouldWelcome(account), false)
  assert.equal(shouldWelcome({ ...account, userId: "two" }), true)
  rememberDismissal()
  assert.equal(shouldWelcome(account), true)
})

test("old coordinates, profile edits and unknown visibility never imply activation", () => {
  const account = { lastLatitude: -31, lastLongitude: -60, displayName: "Luna", isVerified: true }
  assert.equal(radarVisible(account), false)
  assert.equal(canActivate(account), false)
  const pending = { ...account, isVisible: false, invisibleMode: false }
  assert.equal(canActivate(pending), true)
  assert.equal(radarVisible(pending), false)
  assert.equal(canActivate({ ...pending, invisibleMode: true }), false)
  assert.equal(canActivate({ ...pending, isVisible: true }), false)
  assert.equal(canActivate({ ...pending, isVerified: false }), false)
  assert.equal(canActivate({ ...pending, isVerified: false, emailVerificationRequired: false }), true)
})
