import { chromium, expect } from "@playwright/test"
import assert from "node:assert/strict"

const app = process.env.RADAR_NEXT_URL ?? "http://localhost:3000"
const api = "http://127.0.0.1:3211/api"
const browser = await chromium.launch({ executablePath: process.env.RADAR_TEST_CHROMIUM })
const button = (page, name) => page.getByRole("button", { name, exact: true })
const at = Date.now()
const profile = (userId) => ({
  userId,
  username: "luna_24",
  firstName: "Privado",
  lastName: "Prueba",
  isVerified: true,
  displayName: null,
  isVisible: false,
  invisibleMode: false,
  onboardingCompletedAt: null,
  radarInvitePending: false,
  lastLatitude: 1,
  lastLongitude: 2,
})
const a = profile("A")
const b = {
  ...profile("B"),
  username: "sol_33",
  displayName: "Sol",
  onboardingCompletedAt: new Date(at).toISOString(),
}
const writes = []
const errors = []
let failOnce = false
let invalidate
const gps = { latitude: -31.62, longitude: -60.68 }
const shots = process.env.RADAR_TEST_SHOTS
async function capture(page, file) {
  if (shots) await page.waitForTimeout(600)
  if (shots) await page.screenshot({ path: shots + "/" + file + ".png" })
}
async function client(user) {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    permissions: ["geolocation"],
    reducedMotion: "reduce",
  })
  const page = await context.newPage()
  page.setDefaultTimeout(6000)
  page.on("pageerror", (e) => errors.push(e.message))
  await page.addInitScript(
    ({ id, gps }) => {
      localStorage.setItem("radar_token", id)
      window.reads = 0
      navigator.geolocation.getCurrentPosition = (resolve, reject) => {
        window.reads++
        if (window.denied) reject({ code: window.denied })
        else resolve({ coords: gps })
      }
    },
    { id: user.userId, gps },
  )
  await page.routeWebSocket("**/socket.io/*", (socket) => {
    socket.send('0{"sid":"sim","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}')
    socket.onMessage((frame) => {
      if (String(frame).startsWith("40")) socket.send('40{"sid":"sim"}')
      if (user === b && String(frame).includes("radar:watch"))
        invalidate = () => socket.send('42["radar:changed",{}]')
    })
  })
  await page.route(api + "/**", async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.slice(4)
    const data = request.postDataJSON()
    if (request.method() !== "GET") writes.push({ id: user.userId, path, method: request.method(), data })
    if (path === "/profile" && data?.User) Object.assign(user, data.User)
    if (path === "/users/onboarding/complete") user.onboardingCompletedAt = new Date().toISOString()
    if (path === "/users/location") {
      if (failOnce) {
        failOnce = false
        return route.abort()
      }
      if (data.activateRadar) user.isVisible = true
    }
    if (path === "/users/visibility") Object.assign(user, data, { invisibleMode: !data.isVisible })
    const sender = {
      userId: a.userId,
      displayName: a.displayName,
      distanceBand: { min: 250, max: 300 },
      sector: "NW",
      rank: 1,
    }
    const signal = { senderId: "A", signalId: "test", Sender: sender, createdAt: new Date(at).toISOString() }
    const show = user === b && a.isVisible
    const body = {
      "/profile": { data: { User: user, interests: ["music", "coffee"], language: "es" } },
      "/users/visibility": { data: { isVisible: user.isVisible } },
      "/events": { rows: [], count: 0 },
      "/radar/nearby": { data: { users: show ? [sender] : [], signals: show ? [signal] : [], events: [] } },
    }
    await route.fulfill({ json: body[path] ?? { data: [] } })
  })
  return page
}
try {
  let first = await client(a)
  await first.goto(app + "/es/events")
  await expect(first.getByLabel("Apodo público")).toHaveCount(0)
  await first.goto(app + "/es/radar")
  const field = first.getByLabel("Apodo público")
  await expect(field).toHaveValue("luna_24")
  await expect(first.getByText("Privado")).toHaveCount(0)
  await capture(first, "bienvenida")
  await field.fill("x".repeat(51))
  await expect(button(first, "Confirmar apodo")).toBeDisabled()
  await field.fill("  Luna  ")
  await button(first, "Confirmar apodo").click()
  await button(first, "Ahora no").waitFor()
  await capture(first, "visibilidad")
  await button(first, "Ahora no").click()
  await button(first, "Ver agenda").first().waitFor()
  assert.deepEqual(
    writes.filter((w) => w.path === "/profile").map((w) => w.data),
    [{ User: { displayName: "Luna" } }],
  )
  assert.equal(await first.evaluate(() => window.reads), 0)
  assert.equal(a.isVisible, false)
  assert.ok(!writes.some((w) => ["/users/location", "/users/visibility"].includes(w.path)))
  console.log("Returning account, nickname and skip with historical coordinates OK")

  await first.evaluate(() => {
    window.denied = 1
  })
  await button(first, "Activar mi radar").click()
  await expect(first.getByText("Permiso denegado.")).toBeVisible()
  await first.evaluate(() => {
    window.denied = 3
  })
  await button(first, "Reintentar").click()
  await expect(first.getByText(/Se agotó el tiempo/)).toBeVisible()
  assert.ok(!writes.some((w) => w.path === "/users/location"))
  await first.evaluate(() => {
    window.denied = 0
  })
  failOnce = true
  await button(first, "Reintentar").click()
  await expect(first.getByText(/No se pudo actualizar tu ubicación/)).toBeVisible()
  assert.equal(a.isVisible, false)
  await button(first, "Reintentar").click()
  await button(first, "Explorar más").waitFor()
  assert.deepEqual(writes.filter((w) => w.path === "/users/location").at(-1).data, {
    ...gps,
    activateRadar: true,
  })
  await first.evaluate(() => window.dispatchEvent(new Event("pagehide")))
  await first.evaluate(() => window.dispatchEvent(new Event("pageshow")))
  await expect.poll(() => writes.filter((w) => w.path === "/users/location").length).toBe(3)
  assert.deepEqual(writes.filter((w) => w.path === "/users/location").at(-1).data, gps)
  console.log("GPS denial, timeout, network failure, explicit activation and ordinary return OK")

  const second = await client(b)
  await second.goto(app + "/es/radar")
  await button(second, "Activar mi radar").click()
  await button(second, "Luna").waitFor()
  await button(second, "Abrir señal").waitFor()
  await expect.poll(() => typeof invalidate).toBe("function")
  await first.goto(app + "/es/profile")
  await button(first, "Activar modo invisible").waitFor()
  await capture(first, "perfil")
  await button(first, "Cerrar sesion").click()
  await expect.poll(() => writes.some((w) => w.path === "/auth/logout")).toBe(true)
  await first.context().close()
  invalidate()
  await expect(button(second, "Luna")).toBeVisible()
  first = await client(a)
  await first.goto(app + "/es/profile")
  await button(first, "Activar modo invisible").click()
  await button(first, "Hacer visible mi perfil").waitFor()
  invalidate()
  await expect(button(second, "Luna")).toHaveCount(0)
  await expect(button(second, "Abrir señal")).toHaveCount(0)
  await first.goto(app + "/en/radar")
  await expect(button(first, "Go to Profile")).toBeVisible()
  assert.equal(await first.evaluate(() => window.reads), 0)
  assert.ok(!writes.some((w) => w.method === "DELETE"))
  assert.deepEqual(
    writes.filter((w) => w.path === "/users/visibility").map((w) => w.data),
    [{ isVisible: false }],
  )
  assert.deepEqual(errors, [])
  console.log("Logout, prior invisible mode and live invalidation across two clients OK")
} finally {
  await browser.close()
}
