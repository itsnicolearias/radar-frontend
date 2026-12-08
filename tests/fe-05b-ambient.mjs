import assert from "node:assert/strict"
import { mkdir, writeFile } from "node:fs/promises"
import { chromium, expect } from "@playwright/test"

const api = process.env.RADAR_TEST_API ?? "http://127.0.0.1:3211/api"
const evidence = process.env.RADAR_TEST_EVIDENCE
const windowMs = Number(process.env.RADAR_BENCH_MS ?? 8000)
const rounds = Number(process.env.RADAR_BENCH_ROUNDS ?? 3)
const targets = [
  {
    platform: "next",
    route: "/es/radar",
    field: "[data-radar-ambient]",
    before: process.env.RADAR_NEXT_BEFORE ?? "http://localhost:3011",
    after: process.env.RADAR_NEXT_AFTER ?? "http://localhost:3015",
  },
  {
    platform: "expo",
    route: "/radar",
    field: '[data-testid="radar-ambient"]',
    before: process.env.RADAR_EXPO_BEFORE ?? "http://localhost:3013",
    after: process.env.RADAR_EXPO_AFTER ?? "http://localhost:3016",
  },
]

const home = { lastLatitude: -34.6, lastLongitude: -58.4 }
const profile = { showAge: false, showLocation: false, interests: [] }
const name = "Mara"
const eventTitle = "Lectura nocturna"
const signalNote = "¿Alguien cerca de la plaza?"
const self = { userId: "viewer", displayName: "Luz", isVerified: true, isVisible: true, ...home }
const users = [
  { userId: "peer-a", displayName: name, distance: 3100, lastLatitude: -34.581, lastLongitude: -58.376 },
  { userId: "peer-b", displayName: "Valentina", distance: 4700, lastLatitude: -34.575, lastLongitude: -58.44 },
  { userId: "peer-c", displayName: "Simón", distance: 6900, lastLatitude: -34.648, lastLongitude: -58.448 },
].map((user) => ({ ...user, Profile: profile }))
const events = [
  {
    eventId: "event", userId: "organizer", title: eventTitle, location: "Buenos Aires", category: "social",
    latitude: -34.642, longitude: -58.35, distance: 6900, isActive: true, visibility: "public",
    startDate: new Date(Date.now() + 3600_000).toISOString(),
    endDate: new Date(Date.now() + 7200_000).toISOString(),
  },
]
const now = new Date().toISOString()
const signals = [{ signalId: "signal", senderId: users[0].userId, Sender: users[0], note: signalNote, createdAt: now, updatedAt: now, distance: 3100 }]
const settle = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function openRadar(browser, target, variant, populated) {
  const context = await browser.newContext({ viewport: { width: 440, height: 840 }, deviceScaleFactor: 1 })
  await context.addInitScript(() => localStorage.setItem("radar_token", "ambient-browser-fixture"))
  const page = await context.newPage()
  let scans = 0
  let requests = 0
  await page.routeWebSocket("**/socket.io/*", (ws) => {
    ws.send('0{"sid":"ambient","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}')
    ws.onMessage((frame) => {
      if (String(frame).startsWith("40")) ws.send('40{"sid":"ambient"}')
    })
  })
  await page.route(`${api}/**`, async (route) => {
    requests++
    const request = route.request()
    const path = new URL(request.url()).pathname.slice(new URL(api).pathname.length)
    let json = { data: [] }
    if (path === "/profile") json = { data: { User: self, ...profile } }
    if (path === "/radar/nearby") {
      scans++
      json = { data: populated ? { users, events, signals } : { users: [], events: [], signals: [] } }
    }
    if (path.startsWith("/events")) json = { rows: [], count: 0 }
    if (path === "/notifications") json = []
    if (path.endsWith("/unread/count")) json = { count: 0 }
    await route.fulfill({ json })
  })
  await page.goto(target[variant] + target.route)
  await expect.poll(() => scans).toBeGreaterThan(0)
  const event = page.getByRole("button", { name: eventTitle, exact: true })
  const user = page.getByRole("button", { name, exact: true })
  const signal = page.getByRole("button", { name: "📝", exact: true })
  for (const marker of [event, user, signal]) {
    if (populated) await expect(marker).toBeVisible()
    else await expect(marker).toHaveCount(0)
  }
  return { page, context, event, user, signal, scans: () => scans, requests: () => requests }
}

async function sampleMotion(particle) {
  return particle.evaluate((node) => {
    const { transform, opacity } = getComputedStyle(node)
    return [transform, opacity]
  })
}

async function testAmbient(target, view, populated) {
  const { page, event, user, signal } = view
  const field = page.locator(target.field)
  const particles = field.locator(":scope > :not(svg)")
  await expect(particles).toHaveCount(8)
  await expect(field).toHaveAttribute("aria-hidden", "true")
  const geometry = await field.evaluate((node) => {
    const { overflow, pointerEvents } = getComputedStyle(node)
    const sizes = [...node.children].slice(1).map((child) => parseFloat(getComputedStyle(child).width))
    return { overflow, pointerEvents, sizes }
  })
  assert.equal(geometry.overflow, "hidden")
  assert.equal(geometry.pointerEvents, "none")
  assert(geometry.sizes.every((size) => size >= 1 && size <= 4))
  if (target.platform === "next") {
    const periods = await particles.evaluateAll((nodes) =>
      nodes.map((node) => parseFloat(getComputedStyle(node).animationDuration)),
    )
    assert(periods.every((seconds) => seconds >= 5 && seconds <= 10))
    assert(new Set(periods).size > 1)
  }

  const particle = particles.first()
  const before = await sampleMotion(particle)
  await expect.poll(() => sampleMotion(particle)).not.toEqual(before)
  if (!populated) return

  await particle.evaluate((node) => { node.dataset.stabilityCheck = "retained" })
  const position = await particle.evaluate((node) => [getComputedStyle(node).left, getComputedStyle(node).top])
  const scansBefore = view.scans()
  await page.getByText("20 km", { exact: true }).click()
  await expect.poll(view.scans).toBeGreaterThan(scansBefore)
  await expect(particle).toHaveAttribute("data-stability-check", "retained")
  assert.deepEqual(await particle.evaluate((node) => [getComputedStyle(node).left, getComputedStyle(node).top]), position)

  await event.click()
  await expect(page.getByText(eventTitle, { exact: true })).toBeVisible()
  await page.getByRole("button", { name: /^Cerrar(?: detalle)?$/i }).click()
  await user.click()
  await expect(page.getByText(name, { exact: true })).toBeVisible()
  await page.keyboard.press("Escape")
  await signal.click()
  await expect(page.getByText(signalNote, { exact: true })).toBeVisible()
  await page.keyboard.press("Escape")

  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", { configurable: true, value: true })
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" })
    document.dispatchEvent(new Event("visibilitychange"))
  })
  await settle(300)
  const stopped = await sampleMotion(particle)
  await settle(280)
  assert.deepEqual(await sampleMotion(particle), stopped)
  await page.evaluate(() => {
    delete document.hidden
    delete document.visibilityState
    document.dispatchEvent(new Event("visibilitychange"))
  })
  await expect.poll(() => sampleMotion(particle)).not.toEqual(stopped)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await settle(300)
  const reduced = await sampleMotion(particle)
  await settle(280)
  assert.deepEqual(await sampleMotion(particle), reduced)
  await expect(particles).toHaveCount(8)
}

const readMetrics = async (cdp) =>
  Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map(({ name, value }) => [name, value]))
const sorted = (values) => [...values].sort((a, b) => a - b)
const percentile = (values, fraction) => sorted(values)[Math.ceil(values.length * fraction) - 1]

async function measure(view) {
  const { page, context } = view
  const cdp = await context.newCDPSession(page)
  await cdp.send("Performance.enable")
  const before = await readMetrics(cdp)
  const requests = view.requests()
  const frames = await page.evaluate((windowMs) => new Promise((resolve) => {
    const samples = []
    const start = performance.now()
    let previous
    function tick(time) {
      if (previous !== undefined) samples.push(time - previous)
      previous = time
      if (time - start < windowMs) requestAnimationFrame(tick)
      else resolve(samples)
    }
    requestAnimationFrame(tick)
  }), windowMs)
  const after = await readMetrics(cdp)
  await cdp.detach()
  const seconds = frames.reduce((sum, duration) => sum + duration, 0) / 1000
  return {
    frameP95Ms: percentile(frames, 0.95),
    gapsOver25Ms: frames.filter((time) => time > 25).length,
    mainThreadMsPerSecond: (after.TaskDuration - before.TaskDuration) * 1000 / seconds,
    scriptMsPerSecond: (after.ScriptDuration - before.ScriptDuration) * 1000 / seconds,
    apiRequests: view.requests() - requests,
  }
}

if (evidence) await mkdir(evidence, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.RADAR_CHROMIUM, args: ["--no-sandbox"] })
const results = { browser: browser.version(), windowMs, rounds, platforms: {} }
try {
  for (const target of targets) {
    for (const populated of [false, true]) {
      for (const variant of ["before", "after"]) {
        const view = await openRadar(browser, target, variant, populated)
        await settle(3400)
        if (evidence) await view.page.screenshot({
          path: `${evidence}/${target.platform}-${variant}-${populated ? "marcadores" : "vacio"}.png`,
        })
        if (variant === "after") await testAmbient(target, view, populated)
        await view.context.close()
      }
    }
    console.log(`✓ ${target.platform}: capa recortada y excluida de accesibilidad, posiciones estables, pausa y marcadores interactivos`)
  }
  for (const target of targets) {
    const platform = { before: [], after: [] }
    results.platforms[target.platform] = platform
    for (let round = 0; round < rounds; round++) {
      const order = round % 2 ? ["after", "before"] : ["before", "after"]
      for (const variant of order) {
        const view = await openRadar(browser, target, variant, true)
        await settle(3900)
        const metrics = await measure(view)
        assert.equal(metrics.apiRequests, 0)
        platform[variant].push(metrics)
        console.log(target.platform, variant, round + 1, metrics)
        await view.context.close()
      }
    }
  }
  if (evidence) await writeFile(`${evidence}/rendimiento.json`, JSON.stringify(results, null, 2) + "\n")
} finally {
  await browser.close()
}
