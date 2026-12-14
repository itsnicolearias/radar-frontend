import assert from "node:assert/strict"
import { chromium, devices, expect } from "@playwright/test"

const app = process.env.RADAR_NEXT_URL ?? "http://localhost:3000"
const api = process.env.RADAR_TEST_API ?? "http://127.0.0.1:3211/api"
const initialLatitude = -34.6
const longitude = -58.4

function event(eventId, title) {
  return {
    eventId, title, userId: "organizer", category: "social", isActive: true, visibility: "public",
    latitude: initialLatitude, longitude, distance: 100,
    startDate: new Date(Date.now() + 3_600_000).toISOString(),
    endDate: new Date(Date.now() + 7_200_000).toISOString(),
  }
}

const original = event("original", "Feria del barrio")
const next = event("next", "Música en la plaza")
const browser = await chromium.launch({ executablePath: process.env.RADAR_TEST_CHROMIUM })
try {
  for (const device of ["Pixel 7", "Desktop Chrome"]) {
    const context = await browser.newContext(devices[device])
    try {
      await context.addInitScript(({ latitude, longitude }) => {
        localStorage.setItem("radar_token", "events-location-test")
        navigator.geolocation.getCurrentPosition = (callback) => callback({ coords: { latitude, longitude } })
        navigator.geolocation.watchPosition = (callback) => {
          window.updateTestLocation = (latitude) => callback({ coords: { latitude, longitude } })
          return 1
        }
        navigator.geolocation.clearWatch = () => {}
      }, { latitude: initialLatitude, longitude })

      await context.routeWebSocket("**/socket.io/*", (socket) => {
        socket.send('0{"sid":"events-test","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}')
        socket.onMessage((frame) => {
          if (String(frame).startsWith("40")) socket.send('40{"sid":"events-test"}')
        })
      })
      const requests = []
      await context.route(`${api}/**`, async (route) => {
        const url = new URL(route.request().url())
        if (url.pathname === `${new URL(api).pathname}/events`) {
          if (url.searchParams.get("limit") === "1") return route.fulfill({ json: { rows: [], count: 0 } })
          requests.push({ route, query: url.searchParams })
          return
        }
        const json = url.pathname.endsWith("/profile") ? {
          data: { User: { userId: "viewer", lastLatitude: initialLatitude, lastLongitude: longitude } },
        } : { data: [] }
        await route.fulfill({ json })
      })

      async function takeRequest(latitude, radius = 10000) {
        await expect.poll(() => requests.length).toBeGreaterThan(0)
        const { route, query } = requests.shift()
        assert.equal(Number(query.get("latitude")), latitude)
        assert.equal(Number(query.get("radius")), radius)
        assert.equal(query.get("page"), "1")
        return route
      }

      const page = await context.newPage()
      await page.goto(`${app}/es/events`)
      const initial = await takeRequest(initialLatitude)
      await initial.fulfill({ json: { rows: [original], count: 21 } })
      const originalCard = page.getByRole("button", { name: original.title })
      const nextCard = page.getByRole("button", { name: next.title })
      await expect(originalCard).toBeVisible()

      await page.evaluate((latitude) => window.updateTestLocation(latitude), -34.6001)
      const superseded = await takeRequest(-34.6001)
      await expect(originalCard).toBeVisible()
      await page.evaluate((latitude) => window.updateTestLocation(latitude), -34.6002)
      const latest = await takeRequest(-34.6002)
      await expect(originalCard).toBeVisible()
      await latest.fulfill({ json: { rows: [next], count: 1 } })
      await expect(nextCard).toBeVisible()
      const obsoleteResponse = page.waitForResponse(superseded.request().url())
      await superseded.fulfill({ json: { rows: [original], count: 1 } })
      await (await obsoleteResponse).finished()
      await expect(originalCard).toHaveCount(0)

      await page.getByRole("button", { name: "2 km", exact: true }).click()
      const smallerRadius = await takeRequest(-34.6002, 2000)
      await expect(nextCard).toHaveCount(0)
      await smallerRadius.fulfill({ json: { rows: [], count: 0 } })
      await expect(page.getByText("No hay eventos cercanos con estos filtros")).toBeVisible()
      console.log(`${device}: events remain visible during GPS updates and respect radius changes`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
