// Run against Next built with NEXT_PUBLIC_RADAR_VISIBILITY_V1=true and the local test API URL.
import assert from "node:assert/strict"
import { chromium, expect } from "@playwright/test"

const app = process.env.RADAR_NEXT_URL ?? "http://localhost:3000"
const api = process.env.RADAR_TEST_API ?? "http://127.0.0.1:3211/api"
const browser = await chromium.launch({ executablePath: process.env.RADAR_TEST_CHROMIUM })
const coords = { latitude: -31.63, longitude: -60.7 }

async function scenario(name, extra, run, locale = "es") {
  const page = await browser.newPage({ viewport: { width: 360, height: 640 } })
  const user = {
    userId: "viewer", username: "  nautilus-0481 ", displayName: " ", email: "test@example.test",
    firstName: "Private", isVerified: true, isVisible: false, invisibleMode: false,
    lastLatitude: -31, lastLongitude: -60, ...extra,
  }
  const writes = []
  const errors = []
  const mock = { failSave: false, activation: "success", incomplete: false }
  page.on("pageerror", error => errors.push(error.message))
  await page.addInitScript(coords => {
    localStorage.setItem("radar_token", "synthetic")
    window.fixes = 0
    window.watches = 0
    navigator.geolocation.getCurrentPosition = (ok, fail) => {
      window.fixes++
      if (window.hold) window.release = () => ok({ coords })
      else if (window.deny) fail({ message: "denied" })
      else ok({ coords })
    }
    navigator.geolocation.watchPosition = () => ++window.watches
    navigator.geolocation.clearWatch = () => {}
  }, coords)
  await page.routeWebSocket("**/socket.io/*", () => {})
  await page.route(api + "/**", async route => {
    const request = route.request()
    const path = request.url().slice(api.length).split("?")[0]
    if (request.method() === "PATCH") {
      const data = request.postDataJSON()
      writes.push([path, data])
      assert.equal(request.headers().authorization, "Bearer synthetic")
      if (path === "/profile") {
        if (mock.failSave) return route.abort()
        user.displayName = data.User.displayName
        return route.fulfill({ json: { success: true, data: { User: { displayName: user.displayName } } } })
      }
      if (path === "/users/location" && data.activateRadar) {
        user.isVisible = mock.activation !== "rejected"
        if (mock.activation === "lost") return route.abort()
      }
    }
    const data = path === "/profile" ? { User: mock.incomplete ? { userId: user.userId } : user }
      : path === "/radar/nearby" ? { users: [], events: [], signals: [] } : []
    return route.fulfill({ json: { success: true, data, count: 0 } })
  })
  const dialog = page.getByRole("dialog")
  const input = dialog.getByRole("textbox")
  const button = name => dialog.getByRole("button", { name, exact: true })
  const gps = () => page.evaluate(() => [window.fixes, window.watches])
  try {
    await page.goto(app + "/" + locale + "/radar")
    await run({ page, user, writes, mock, dialog, input, button, gps,
      save: button("Solo guardar apodo"), activate: button("Guardar apodo y activar Radar") })
    assert.deepEqual(errors, [])
    console.log(name, "OK")
  } finally {
    await page.close()
  }
}

try {
  await scenario("returning user, old coordinates, save only", {}, async ({ input, save, activate, gps, writes, dialog, user }) => {
    await expect(input).toHaveValue("nautilus-0481")
    await expect(save).toBeInViewport({ ratio: 1 })
    await expect(activate).toBeInViewport({ ratio: 1 })
    await input.press("Enter")
    assert.deepEqual(writes, [])
    await input.fill("  Luna  ")
    await save.evaluate(el => { el.click(); el.click() })
    await expect(dialog).toHaveCount(0)
    assert.deepEqual(writes, [["/profile", { User: { displayName: "Luna" } }]])
    assert.deepEqual(await gps(), [0, 0])
    assert.equal(user.isVisible, false)
  })

  await scenario("empty suggestion, validation, network failure, GPS retry", { username: null },
    async ({ page, input, activate, gps, mock, writes, dialog, button }) => {
      await expect(input).toHaveValue("")
      for (const value of [" ", "🌎".repeat(51)]) {
        await input.fill(value)
        await activate.click()
        await expect(input).toBeFocused()
        await expect(dialog.getByRole("alert")).toContainText("1 y 50")
      }
      assert.deepEqual(writes, [])
      mock.failSave = true
      await input.fill("Luna")
      await activate.click()
      await expect(dialog.getByRole("alert")).toContainText("guardar")
      await expect(input).toHaveValue("Luna")
      await expect(input).toBeFocused()
      assert.deepEqual(await gps(), [0, 0])
      mock.failSave = false
      await page.evaluate(() => { window.deny = true })
      await activate.evaluate(el => { el.click(); el.click() })
      await expect(input).not.toBeEditable()
      await expect(button("Terminar sin activar")).toBeEnabled()
      assert.deepEqual(await gps(), [1, 0])
      await page.evaluate(() => { window.deny = false })
      mock.activation = "lost"
      mock.incomplete = true
      await button("Reintentar activación").click()
      await expect(button("Comprobar activación")).toBeEnabled()
      mock.incomplete = false
      await button("Comprobar activación").click()
      await expect(dialog).toHaveCount(0)
      assert.deepEqual(await gps(), [2, 1])
      assert.deepEqual(writes.map(([path]) => path), ["/profile", "/profile", "/users/location"])
      assert.deepEqual(writes.at(-1)[1], { ...coords, activateRadar: true, noticeVersion: "radar-visibility-v1" })
    })

  await scenario("server still hidden", {}, async ({ mock, activate, button, dialog, writes }) => {
    mock.activation = "rejected"
    await activate.click()
    await button("Terminar sin activar").click()
    await expect(dialog).toHaveCount(0)
    assert.equal(writes.length, 2)
  })

  await scenario("close during location request", {}, async ({ page, activate, dialog, writes }) => {
    await page.evaluate(() => { window.hold = true })
    await activate.click()
    await page.waitForFunction(() => !!window.release)
    await page.keyboard.press("Escape")
    await expect(dialog).toHaveCount(0)
    await page.evaluate(() => window.release())
    assert.equal(writes.length, 1)
  })

  await scenario("mandatory email, resend, short viewport", { isVerified: false },
    async ({ button, activate, page, save, dialog, gps }) => {
      await button("Reenviar correo de verificación").click()
      await expect(dialog.getByRole("status")).toContainText("nuevo enlace")
      await expect(activate).toHaveCount(0)
      await page.setViewportSize({ width: 360, height: 310 })
      await save.click()
      await expect(dialog).toHaveCount(0)
      assert.deepEqual(await gps(), [0, 0])
    })

  for (const state of ["isVisible", "invisibleMode"]) {
    await scenario(state, { [state]: true }, async ({ activate, save, dialog, writes, gps }) => {
      await expect(save).toBeVisible()
      await expect(activate).toHaveCount(0)
      const before = await gps()
      await save.click()
      await expect(dialog).toHaveCount(0)
      assert.deepEqual(await gps(), before)
      assert.equal(writes.filter(([path]) => path === "/users/visibility").length, 0)
      if (state === "invisibleMode") assert.deepEqual(before, [0, 0])
    })
  }

  await scenario("named account stays visible", { displayName: " Sol ", isVisible: true },
    async ({ dialog, writes, gps }) => {
      await expect.poll(gps).toEqual([1, 1])
      await expect(dialog).toHaveCount(0)
      assert.deepEqual(writes, [["/users/location", coords]])
    })

  await scenario("late suggestion respects a cleared draft", { isVerified: false, username: null },
    async ({ user, page, input, activate, dialog, writes }) => {
      await expect(input).toHaveValue("")
      user.username = "  sol  "
      await page.evaluate(() => window.dispatchEvent(new Event("focus")))
      await expect(input).toHaveValue("sol")
      await input.fill("")
      user.isVerified = true
      await page.evaluate(() => window.dispatchEvent(new Event("focus")))
      await expect(activate).toBeVisible()
      await expect(input).toHaveValue("")
      await page.keyboard.press("Escape")
      await expect(dialog).toHaveCount(0)
      assert.deepEqual(writes, [])
    })

  await scenario("localized policy, backdrop and dismissal", {}, async ({ dialog, input, page, writes, gps }) => {
    await expect(dialog.getByRole("link", { name: "Privacy policy" })).toHaveAttribute("href", "/en/privacy-policy")
    await input.fill("Draft")
    await page.mouse.click(3, 3)
    await expect(dialog).toHaveCount(0)
    await page.reload()
    await expect(page.getByText(/Invisible mode enabled/i)).toBeVisible()
    await expect(dialog).toHaveCount(0)
    assert.deepEqual(writes, [])
    assert.deepEqual(await gps(), [0, 0])
  }, "en")
} finally {
  await browser.close()
}
