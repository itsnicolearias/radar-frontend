import assert from "node:assert/strict"
import { chromium } from "playwright-core"
import { mkdir } from "node:fs/promises"
const app = "http://localhost:3000"
// Only run against a disposable local API, Mailpit and the fixtures from Agent A.
const api = "http://127.0.0.1:3211/api"
const password = process.env.RADAR_FIXTURE_PASSWORD
assert.ok(password)
const address = "luz" + Date.now() + "@example.test"
const id = (n) => "10000000-0000-4000-8000-" + String(n).padStart(12, "0")
const detail = "/es/events/" + id(1)
async function call(path, method, token, body) {
  return fetch(api + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body && JSON.stringify(body),
  })
}
async function session(name) {
  const r = await call("/auth/login", "POST", null, { email: name + "@example.test", password })
  assert.ok(r.ok)
  return (await r.json()).data.token
}
const folder = "docs/fase-1/"
await mkdir(folder, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.RADAR_TEST_CHROMIUM || "/usr/bin/chromium",
})
const errors = []
const page = await browser.newPage({
  locale: "es-AR",
  viewport: { width: 360, height: 780 },
  reducedMotion: "reduce",
})
page.setDefaultTimeout(10000)
page.on("pageerror", (e) => errors.push(e.message))
const requests = []
page.on("request", (r) => {
  if (r.method() !== "OPTIONS" && r.url().includes(":3211/api"))
    requests.push([r.method(), new URL(r.url()).pathname])
})
const goto = (path) => page.goto(app + path)
const btn = (name) => page.getByRole("button", { name, exact: true })
const click = (name) => btn(name).first().click()
const visible = (text) => page.getByText(text, { exact: false }).first().waitFor()
const shot = (file) => page.screenshot({ path: folder + file + ".png" })
try {
  await page.addInitScript(() => {
    window.prompts = 0
    Object.defineProperty(navigator, "share", { value: async (data) => (window.shared = data) })
    Object.defineProperty(navigator, "geolocation", {
      value: {
        getCurrentPosition: (success, deny) => {
          window.prompts++
          if (window.allowGPS) success({ coords: { latitude: -31.623, longitude: -60.677 } })
          else deny({ code: 1 })
        },
      },
    })
  })
  for (const width of [320, 360, 390, 430, 1280]) {
    await page.setViewportSize({ width, height: width === 320 ? 568 : 810 })
    await goto("/es/events")
    await visible("1 lugar libre")
    assert.equal(await page.evaluate(() => window.prompts), 0)
    await shot("agenda-" + width)
    const nav = page.locator("nav")
    const top = (await nav.boundingBox()).y
    for (let n = 0; n < 2; n++) {
      await click("Cargar más")
      await visible("Actividad sintética " + (n ? 50 : 40))
    }
    await page.getByText("Actividad sintética 50", { exact: true }).scrollIntoViewIfNeeded()
    assert.equal((await nav.boundingBox()).y, top)
    assert.equal(await page.locator("main").evaluate((m) => m.scrollWidth <= m.clientWidth), true)
    if (width === 360) {
      const offset = await page.locator("main").evaluate((m) => m.scrollTop)
      await page.getByRole("button", { name: "Ver evento", exact: true }).last().click()
      await visible("Me interesa")
      await click("← Eventos")
      await page.locator("nav").waitFor()
      await visible("Actividad sintética 50")
      assert.ok((await page.locator("main").evaluate((m) => m.scrollTop)) > offset - 500)
    }
    console.log("pagination", width)
  }
  await page.setViewportSize({ width: 360, height: 780 })
  await goto("/es/events")
  await click("Usar mi ubicación")
  await visible("Sin ubicación")
  await page.context().grantPermissions(["geolocation"])
  await page.evaluate(() => (window.allowGPS = true))
  const nearby = page.waitForRequest(
    (r) => r.method() === "GET" && r.url().includes("/events?") && r.url().includes("latitude="),
  )
  await click("Usar mi ubicación")
  assert.ok(+new URL((await nearby).url()).searchParams.get("radius") <= 10000)
  await click("Cerca mío")
  await click("Elegir ciudad")
  await click("Planes")
  await visible("Mates en la Costanera")
  await click("Compartir")
  const share = await page.evaluate(() => window.shared)
  assert.equal(share.url, (process.env.NEXT_PUBLIC_APP_URL || app) + detail)
  assert.doesNotMatch(JSON.stringify(share), /token|latitud|whatsapp/i)
  assert.equal(
    requests.some(([m, p]) => m !== "GET" || !p.startsWith("/api/events")),
    false,
  )
  await goto("/en/events?detail=" + id(1))
  await visible("Join")
  await goto("/es/events/" + id(51))
  await visible("Actividad no disponible")
  await goto("/es/events/" + id(52))
  await visible("Actividad no disponible")
  assert.equal(await btn("Me sumo").count(), 0)
  await goto(detail)
  await visible("Me sumo")
  await shot("detalle")
  assert.equal(
    await page.locator('meta[property="og:title"]').getAttribute("content"),
    "Mates en la Costanera",
  )
  assert.doesNotMatch(await page.content(), /chat\.whatsapp\.com|whatsappGroupUrl/)
  await click("Me sumo")
  await page.locator('a[href*="register?next"]').click()
  for (const [key, value] of Object.entries({
    firstName: "Luz",
    lastName: "Sol",
    email: address,
    password: password,
    confirmPassword: password,
  }))
    await page.locator("#" + key).fill(value)
  await page.getByRole("checkbox").check()
  await page.locator('button[type="submit"]').click()
  await visible("Así te van a ver")
  const nickname = page.getByLabel("Apodo público")
  assert.notEqual(await nickname.inputValue(), "Luz")
  if (!(await nickname.inputValue())) await nickname.fill("luz_sintetica")
  await shot("bienvenida")
  await click("Confirmar apodo")
  await click("Ahora no")
  await visible("Me sumo")
  const sessionToken = await page.evaluate(() => localStorage.getItem("radar_token"))
  const profile = (await (await call("/profile", "GET", sessionToken)).json()).data.User
  assert.ok(profile.onboardingCompletedAt)
  assert.equal(profile.isVisible, false)
  assert.equal(await page.evaluate(() => window.prompts), 0)
  assert.ok(!requests.some(([, path]) => path === "/api/users/location"))
  assert.equal(
    requests.some(([, p]) => p.endsWith("/join")),
    false,
  )
  await click("Me sumo")
  await click("Confirmar")
  await visible("Ya estás dentro")
  assert.equal(
    requests.some(([, p]) => p.endsWith("/whatsapp")),
    false,
  )
  await click("Abrir grupo de WhatsApp")
  await visible("Tu número")
  await click("Volver")
  await click("Participantes")
  await page.getByText("Sol", { exact: true }).last().waitFor()
  await page.route("https://chat.whatsapp.com/**", (r) => r.abort())
  const group = page.waitForRequest("https://chat.whatsapp.com/**")
  await click("Abrir grupo de WhatsApp")
  await click("Confirmar")
  await group
  await goto("/es/events")
  await click("Me sumé")
  await click("Ver plan")
  await visible("Ya estás dentro")
  await click("Salir del plan")
  await click("Confirmar")
  await visible("Me sumo")
  const luna = await session("luna"),
    mar = await session("mar")
  const path = "/events/" + id(1) + "/join"
  const results = await Promise.all([luna, mar].map((t) => call(path, "POST", t)))
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 409])
  assert.equal((await results.find((r) => r.status === 409).json()).code, "PLAN_FULL")
  await btn("Completo").waitFor()
  const winner = results[0].ok ? luna : mar
  assert.ok((await call(path, "DELETE", winner)).ok)
  await visible("Me sumo")
  assert.equal((await call("/events/" + id(1) + "/whatsapp", "GET", winner)).status, 403)
  await click("Me sumo")
  let first = true
  await page.route("**/api/events/*/join", async (route) => {
    if (first && route.request().method() === "POST") {
      first = false
      assert.ok((await call(path, "POST", luna)).ok)
    }
    await route.continue()
  })
  const conflict = page.waitForResponse((r) => r.url().endsWith("/join") && r.status() === 409)
  await click("Confirmar")
  await conflict
  await btn("Completo").waitFor()
  assert.ok((await call(path, "DELETE", luna)).ok)
  await visible("Me sumo")
  console.log("anonymous, conversion, conflict OK")
  await goto("/es/events/" + id(2))
  await visible("Agenda de prueba")
  await click("Me interesa")
  await click("Confirmar")
  await visible("Ya no me interesa")
  await click("Ya no me interesa")
  await click("Confirmar")
  await visible("Me interesa")
  await click("Reportar")
  await page.getByLabel(/Motivo/).fill("Prueba local de revisión")
  await click("Confirmar")
  await visible("Reporte enviado")
  await goto("/es/events")
  await click("Filtros +")
  await click("Música")
  await visible("Taller recurrente")
  await click("+ Crear")
  await click("Crear plan")
  await page.getByLabel("Título", { exact: true }).fill("Borrador")
  await page.getByLabel("Asistentes máx.").fill("1")
  await page.getByLabel("Invitación de WhatsApp (opcional)").fill("https://example.test/")
  await click("Crear plan")
  await visible("Ingresá un entero de al menos 2")
  await visible("Usá una invitación HTTPS")
  assert.equal(await page.getByLabel("Título", { exact: true }).inputValue(), "Borrador")
  console.log("interest, report and validation OK")
  await goto("/es/profile")
  await btn("Música").waitFor()
  await click("Música")
  await click("Café")
  await click("Guardar cambios")
  await page.waitForTimeout(500)
  await goto("/en/profile")
  for (const label of ["Music", "Coffee"]) assert.equal(await btn(label).getAttribute("aria-pressed"), "true")
  for (const [token, latitude] of [
    [luna, -31.622],
    [mar, -31.621],
  ])
    assert.ok(
      (await call("/users/location", "PATCH", token, { latitude, longitude: -60.677, activateRadar: true }))
        .ok,
    )
  await page.evaluate(() => localStorage.clear())
  await goto("/es/login?next=/radar")
  await page.locator("#email").fill("sol@example.test")
  await page.locator("#password").fill(password)
  await page.locator('button[type="submit"]').click()
  await btn("Activar mi radar").waitFor()
  assert.equal(await page.evaluate(() => window.prompts), 0)
  await page.context().grantPermissions(["geolocation"])
  await page.evaluate(() => (window.allowGPS = true))
  await click("Activar mi radar")
  await visible("1–10 / 27")
  await page.waitForTimeout(950)
  const markerStyle = (button) => ({
    background: getComputedStyle(button).backgroundColor,
    icon: button.querySelector("svg")?.innerHTML,
    size: [button.offsetWidth, button.offsetHeight],
  })
  const planMarker = await btn("Plan · Mates en la Costanera").evaluate(markerStyle)
  assert.ok(planMarker.icon)
  assert.deepEqual(planMarker, await btn("Feria municipal de prueba").evaluate(markerStyle))
  await shot("radar")
  await btn("Luna").waitFor()
  assert.ok((await call("/auth/logout", "POST", luna)).ok)
  await click("Explorar más")
  await click("Explorar más")
  await click("Explorar más")
  await visible("1–10 / 27")
  await btn("Luna").waitFor()
  const second = await session("luna")
  const visibility = (isVisible) => call("/users/visibility", "PATCH", second, { isVisible })
  assert.ok((await visibility(false)).ok)
  await btn("Luna").waitFor({ state: "detached" })
  assert.equal(await btn("Abrir señal").count(), 0)
  assert.ok((await visibility(true)).ok)
  await btn("Luna").waitFor()
  await btn("Abrir señal").waitFor()
  console.log("Logout persistence and live visibility invalidation OK")
  await click("Explorar más")
  await visible("11–20 / 27")
  await click("Explorar más")
  await visible("21–27 / 27")
  await click("Explorar más")
  await visible("1–10 / 27")
  for (const name of ["Todos", "Personas", "Señales", "Eventos", "Planes"])
    assert.equal(await btn(name).and(page.locator("button[aria-pressed]")).count(), 0)
  await click("Abrir señal")
  await visible("Respuesta privada")
  await page.route("**/api/connections", (r) => r.fulfill({ status: 503, json: {} }), { times: 1 })
  await click("Enviar solicitud")
  await visible("No se pudo completar")
  await click("Enviar solicitud")
  await btn("Pendiente").waitFor()
  await page.route("**/api/messages", (r) => r.fulfill({ status: 503, json: {} }), { times: 1 })
  await page.getByLabel("Respuesta privada").fill("¿A qué hora?")
  await click("Responder en privado")
  await visible("No se pudo completar")
  assert.equal(await page.getByLabel("Respuesta privada").inputValue(), "¿A qué hora?")
  const sent = page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/messages"))
  await click("Responder en privado")
  assert.ok((await sent).postDataJSON().signalId)
  await visible("Respuesta enviada")
  await shot("respuesta")
  assert.equal(requests.filter(([m, p]) => p === "/api/messages" && m === "POST").length, 2)
  await goto(detail)
  await click("Administrar")
  await page.getByLabel("Zona o barrio").fill("Costanera Este")
  await click("Guardar cambios")
  await visible("Costanera Este")
  await click("Administrar")
  await page.getByLabel("Zona o barrio").fill("Costanera")
  await click("Guardar cambios")
  await visible("Organizás este plan")
  console.log("organizer edits OK")
  await goto("/es/reset-password#token=" + "0".repeat(64))
  await page.getByLabel("Contraseña", { exact: true }).fill(password)
  await page.getByLabel("Confirmá tu contraseña").fill(password)
  await click("Guardar contraseña")
  await visible("Enlace usado o vencido")
  assert.doesNotMatch(page.url(), /token/)
  await click("Solicitar otro enlace")
  await page.getByLabel("Email").fill(address)
  await click("Enviar enlace")
  await visible("30 minutos")
  console.log("interests, radar, signals, recovery OK")
  const inbox = "http://127.0.0.1:8125/api/v1/"
  let token
  for (let i = 0; i < 20 && !token; i++) {
    const { messages } = await (await fetch(inbox + "messages")).json()
    const mail = messages.find((m) => m.To.some((u) => u.Address === address))
    if (mail) {
      const { HTML } = await (await fetch(inbox + "message/" + mail.ID)).json()
      token = HTML.match(/#token=([a-f0-9]{64})/i)?.[1]
    }
    if (!token) await page.waitForTimeout(250)
  }
  assert.ok(token)
  await goto("/en/reset-password#token=" + token)
  await page.getByLabel("Password", { exact: true }).fill(password + "new")
  await page.getByLabel("Confirm password").fill(password + "new")
  await click("Save password")
  await visible("Password updated")
  await goto("/es/login?next=https%3A%2F%2Fexample.invalid")
  await page.locator("#email").fill(address)
  await page.locator("#password").fill(password + "new")
  await page.locator('button[type="submit"]').click()
  await btn("Activar mi radar").waitFor()
  assert.equal(page.url(), app + "/es/radar")
  console.log("existing login and invalid redirect OK")
  await page.evaluate(() => (window.allowGPS = true))
  await click("Activar mi radar")
  await btn("Explorar más").waitFor()
  const deletes = []
  page.on("request", (r) => {
    if (r.url().endsWith("/users/location") && r.method() === "DELETE") deletes.push(r.url())
  })
  await page.context().clearPermissions()
  await btn("Activar mi radar").waitFor()
  assert.deepEqual(deletes, [])
  assert.equal(await btn("Explorar más").count(), 0)
  console.log("browser permission revocation OK")
  assert.deepEqual(errors, [])
} catch (err) {
  console.log(
    new URL(page.url()).pathname,
    (await page.locator("body").innerText()).slice(0, 720),
    errors.slice(0, 3),
  )
  await page.screenshot({ path: "/tmp/failure.png" })
  throw err
} finally {
  await browser.close()
}
