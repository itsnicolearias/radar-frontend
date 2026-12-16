import assert from "node:assert/strict"
import { chromium, devices, expect } from "@playwright/test"

const app = process.env.RADAR_NEXT_URL ?? "http://localhost:3000"
const api = process.env.RADAR_TEST_API ?? "http://127.0.0.1:3211/api"
const sdk = `
  window.google = { accounts: { id: {
    initialize(options) { window.options = options },
    renderButton(container, options) {
      const button = document.createElement("button")
      button.type = "button"
      button.textContent = options.locale === "en" ? "Continue with Google" : "Continuar con Google"
      button.style.cssText = "height:40px;color:black;background:white;border-radius:24px;width:" + options.width + "px"
      button.onclick = () => {
        options.click_listener()
        if (!window.holdPopup) window.options.callback({ credential: "google-test-credential" })
      }
      container.append(button)
    },
  } } }
`
const browser = await chromium.launch({ executablePath: process.env.RADAR_TEST_CHROMIUM })
try {
  for (const device of ["Pixel 7", "Desktop Chrome"]) {
    const context = await browser.newContext(devices[device])
    const page = await context.newPage()
    page.setDefaultTimeout(8000)
    const errors = []
    page.on("pageerror", (error) => errors.push(error.message))
    let scenario = "new"
    let mismatch = false
    const requests = []
    const sockets = []
    const user = { userId: "1", email: "test@example.org", isVerified: true, displayName: null, isVisible: false }
    const success = (token) => ({ success: true, data: { user, token } })
    await context.routeWebSocket("**/socket.io/*", (socket) => {
      socket.send('0{"sid":"auth-test","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}')
      socket.onMessage((frame) => {
        if (String(frame).startsWith("40")) {
          sockets.push(JSON.parse(String(frame).slice(2)).token)
          socket.send('40{"sid":"auth-test"}')
        }
      })
    })
    await context.route("https://accounts.google.com/gsi/client*", (route) =>
      scenario === "blocked" ? route.abort() : route.fulfill({ contentType: "text/javascript", body: sdk }))
    await context.route(`${api}/**`, async (route) => {
      const request = route.request()
      const path = request.url().slice(api.length)
      const data = request.postDataJSON()
      requests.push({ path, data, authorization: request.headers().authorization })
      if (path === "/auth/google") {
        if (scenario === "error") return route.fulfill({ status: 500, json: { message: "internal" } })
        if (scenario === "new" && !data.acceptedTerms) {
          return route.fulfill({ status: 428, json: { code: "GOOGLE_REGISTRATION_REQUIRED", missingFields: ["lastName"] } })
        }
        if (scenario === "link") {
          return route.fulfill({ status: 409, json: { code: "GOOGLE_LINK_REQUIRED", email: user.email } })
        }
        return route.fulfill({ json: success("radar-" + scenario) })
      }
      if (path === "/auth/login" && data.password === "incorrect") return route.fulfill({ status: 401, json: {} })
      if (path === "/auth/login" || path === "/auth/register") return route.fulfill({ json: success("radar-password") })
      if (path === "/auth/google/link") {
        const linked = success("radar-linked")
        if (mismatch) linked.data.user = { ...user, userId: "unexpected" }
        return route.fulfill({ json: linked })
      }
      return route.fulfill({ json: path === "/profile" ? { data: { User: user } } : { data: [], count: 0 } })
    })

    const stored = () => page.evaluate(() => localStorage.getItem("radar_token"))
    const google = page.getByRole("button", { name: /Continu(ar|e).*Google/ })
    const fit = async () => expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const visit = async (path) => {
      await page.goto(app + path)
      await expect(google).toBeVisible()
      await fit()
      assert.equal(await page.evaluate(() => options.ux_mode), "popup")
      assert.equal(await page.evaluate(() => options.auto_select), false)
      assert.ok((await google.boundingBox()).y < (await page.locator("#email").boundingBox()).y)
    }

    await visit("/es/register")
    await page.evaluate(() => { window.holdPopup = true })
    await google.click()
    await page.getByText("Cancelar", { exact: true }).click()
    await expect(page.getByText(/Se canceló/)).toBeVisible()
    assert.equal(requests.length, 0)
    await page.evaluate(() => { window.holdPopup = false })
    await google.click()
    await expect(page.getByText(/Terminá de crear/)).toBeVisible()
    await fit()
    assert.equal(await stored(), null)
    const create = page.getByRole("button", { name: "Crear cuenta" })
    await expect(create).toBeDisabled()
    await page.getByRole("textbox", { name: "Apellido" }).fill("Test")
    await expect(create).toBeDisabled()
    await page.getByRole("checkbox").check()
    await create.click()
    await page.waitForURL("**/es/radar")
    assert.deepEqual(requests.filter(({ path }) => path === "/auth/google").map(({ data }) => data), [
      { idToken: "google-test-credential", language: "es", acceptedTerms: false },
      { idToken: "google-test-credential", language: "es", acceptedTerms: true, lastName: "Test" },
    ])
    assert.equal(await stored(), "radar-new")
    await expect(page.getByText("Elige tu apodo")).toBeVisible()
    await expect(page.getByText(/Confirma tu email|Correo pendiente/)).toHaveCount(0)
    await expect.poll(() => sockets).toContain("radar-new")
    await page.getByText("Continuar al radar").click()
    await page.reload()
    await expect.poll(() => requests.some((r) => r.path === "/profile" && r.authorization === "Bearer radar-new")).toBe(true)
    await expect(page.getByText("Modo invisible activado")).toBeVisible()
    await expect(page.getByText("Elige tu apodo")).toHaveCount(0)
    await page.goto(app + "/es/profile")
    await page.getByRole("button", { name: "Cerrar sesion" }).click()
    await expect.poll(stored).toBeNull()

    scenario = "link"
    await visit("/en/login")
    await google.click()
    await expect(page.getByText(/You already have/)).toBeVisible()
    const password = page.getByLabel("Radar password")
    await password.fill("incorrect")
    const link = page.getByRole("button", { name: "Sign in and link accounts" })
    await link.click()
    await expect(page.getByText(/couldn’t verify/)).toBeVisible()
    assert.equal(await stored(), null)
    assert.equal(requests.filter((r) => r.path === "/auth/google/link").length, 0)
    mismatch = true
    await password.fill("test-password")
    await link.click()
    await expect(page.getByText(/couldn’t complete sign-in/)).toBeVisible()
    assert.equal(await stored(), null)
    mismatch = false
    await google.click()
    await password.fill("test-password")
    await link.click()
    await page.waitForURL("**/en/radar")
    assert.equal(await stored(), "radar-linked")
    assert.deepEqual(requests.find((r) => r.path === "/auth/google/link"), {
      path: "/auth/google/link", data: { idToken: "google-test-credential" }, authorization: "Bearer radar-password",
    })

    await page.evaluate(() => localStorage.clear())
    scenario = "error"
    await visit("/es/login")
    await google.click()
    await expect(page.getByText(/No pudimos completar/)).toBeVisible()
    scenario = "returning"
    user.userId = "2"
    await google.click()
    await page.waitForURL("**/es/radar")
    await expect(page.getByText(/Elige tu apodo|Correo pendiente/)).toHaveCount(0)
    assert.equal(await stored(), "radar-returning")
    await expect.poll(() => sockets).toContain("radar-returning")
    assert.ok(!await page.evaluate(() => JSON.stringify([localStorage, sessionStorage]).includes("google-test-credential")))

    await page.evaluate(() => localStorage.clear())
    scenario = "blocked"
    user.isVerified = false
    await page.goto(app + "/es/login")
    await expect(page.getByText(/Google no está disponible/)).toBeVisible()
    await page.locator("#email").fill(user.email)
    await page.locator("#password").fill("test-password")
    await page.getByRole("button", { name: "Iniciar sesion" }).click()
    await page.waitForURL("**/es/radar")
    await expect(page.getByText("Confirma tu email")).toBeVisible()
    assert.equal(await stored(), "radar-password")
    await page.evaluate(() => localStorage.clear())
    scenario = "traditional"
    await visit("/en/register")
    for (const [id, value] of Object.entries({
      firstName: "Test", lastName: "User", email: user.email, password: "test-password", confirmPassword: "test-password",
    })) {
      await page.locator("#" + id).fill(value)
    }
    const signup = page.getByRole("button", { name: "Create account" })
    await signup.click()
    await expect(page.getByText(/You must accept/)).toBeVisible()
    await page.getByRole("checkbox").check()
    await signup.click()
    await page.waitForURL("**/en/radar")
    assert.deepEqual(requests.find((r) => r.path === "/auth/register").data, {
      firstName: "Test", lastName: "User", email: user.email, password: "test-password", language: "en",
    })
    assert.equal(await stored(), "radar-password")
    assert.deepEqual(errors, [])
    await context.close()
    console.log(device, "OK")
  }
} finally {
  await browser.close()
}
