import assert from "node:assert/strict"
import { mkdir } from "node:fs/promises"
import { chromium, expect } from "@playwright/test"

const site = process.env.RADAR_TEST_URL ?? "http://localhost:3000"
const api = process.env.RADAR_TEST_API ?? "http://127.0.0.1:3211/api"
const recording = process.env.RADAR_TEST_EVIDENCE
if (recording) await mkdir(recording, { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.RADAR_CHROMIUM, args: ["--no-sandbox"] })
const me = { userId: "me", displayName: "Luz", isVerified: true, lastLatitude: -34.6, lastLongitude: -58.4 }
const peer = { userId: "peer", displayName: "Vale", Profile: { showAge: false }, distance: 120 }
const now = new Date().toISOString()
const message = (messageId, content, sent = false) => ({
  messageId, content, createdAt: now, isRead: !sent, deletedFor: [],
  senderId: sent ? me.userId : peer.userId, receiverId: sent ? peer.userId : me.userId,
  Sender: sent ? me : peer, Receiver: sent ? peer : me,
})
const history = message("history", "Mensaje del historial")
const fresh = { ...message("new", "Mensaje recibido"), isRead: false }
const event = {
  eventId: "event", userId: "organizer", title: "Café y lectura", location: "Buenos Aires", category: "social",
  latitude: -34.6, longitude: -58.4, startDate: "2030-05-04T18:00:00Z", endDate: "2030-05-04T21:00:00Z",
  InterestedUsers: [], interestedCount: 0, isActive: true, visibility: "public",
}
const connection = { connectionId: "request", Sender: peer, senderId: peer.userId, receiverId: me.userId, status: "pending", createdAt: now }
const historicalNotice = { notificationId: "history", userId: me.userId, type: "CONNECTION_REQUEST", message: "Notificación histórica", isRead: false, createdAt: now }
const liveNotice = { ...historicalNotice, notificationId: "live", message: "Notificación en vivo" }
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function session(reducedMotion = "no-preference") {
  const context = await browser.newContext({
    viewport: { width: 440, height: 800 },
    reducedMotion,
    ...(recording && reducedMotion === "no-preference" ? { recordVideo: { dir: recording } } : {}),
  })
  await context.addInitScript(() => localStorage.setItem("radar_token", "feedback-fixture"))
  const page = await context.newPage()
  const sockets = []
  let unread = 0
  let interested = false
  let interestRequests = 0
  let rejectInterest = false
  let accepted = false
  let readRequests = 0
  await page.routeWebSocket("**/socket.io/*", (ws) => {
    ws.send('0{"sid":"fixture","upgrades":[],"pingInterval":25000,"pingTimeout":20000,"maxPayload":1000000}')
    ws.onMessage((frame) => {
      if (String(frame).startsWith("40")) {
        ws.send('40{"sid":"radar-fixture"}')
        sockets.push(ws)
      }
    })
    ws.onClose(() => {
      const index = sockets.indexOf(ws)
      if (index >= 0) sockets.splice(index, 1)
    })
  })
  await page.route(`${api}/**`, async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname.replace(new URL(api).pathname, "")
    const method = request.method()
    let response = { data: [] }
    let status = 200
    if (path === "/profile") response = { data: { User: me, interests: [] } }
    if (path === "/messages/peer") response = { data: [history] }
    if (path === "/messages" && method === "GET") response = { data: { conversations: [{ conversationId: "conversation", user: peer, lastMessage: history, unreadCount: unread }] } }
    if (path === "/messages" && method === "POST") {
      await sleep(350)
      response = { data: message("sent", request.postDataJSON().content, true) }
    }
    if (path === "/messages/read") {
      unread = 0
      readRequests++
    }
    if (path === "/messages/unread/count") response = { count: unread }
    if (path === "/notifications") response = [historicalNotice]
    if (path === "/notifications/unread/count") response = { count: 7 }
    if (path === "/connections/pendings") response = { data: accepted ? [] : [connection] }
    if (path === "/connections/request") accepted = true
    if (path === "/events") response = { rows: [{ ...event, InterestedUsers: interested ? [me] : [] }], count: 1 }
    if (path === "/events/event/interest") {
      interestRequests++
      await sleep(220)
      if (rejectInterest) status = 500
      else interested = method === "POST"
    }
    if (path === "/radar/nearby") response = { data: { users: [], events: [], signals: [] } }
    if (path === "/signals/send") {
      await sleep(320)
      response = { signalId: "signal", note: request.postDataJSON().note, Sender: me, senderId: me.userId, createdAt: now, distance: 0 }
    }
    await route.fulfill({ status, json: response })
  })
  const emit = async (type, payload) => {
    await expect.poll(() => sockets.length).toBe(1)
    sockets[0].send("42" + JSON.stringify([type, payload]))
  }
  return {
    context, page, emit, setUnread: (count) => { unread = count },
    readRequests: () => readRequests, interestRequests: () => interestRequests,
    rejectInterest: () => { rejectInterest = true },
  }
}

function watchMotion(page, text) {
  return page.evaluate((text) => {
    window.radarMotionSamples = []
    cancelAnimationFrame(window.radarMotionFrame)
    const inspect = () => {
      const content = [...document.querySelectorAll("p, span, button")].find((node) => node.textContent === text)
      const view = content?.closest("[data-feedback]")
      if (view) window.radarMotionSamples.push(Number(getComputedStyle(view).opacity))
      window.radarMotionFrame = requestAnimationFrame(inspect)
    }
    inspect()
  }, text)
}

async function animated(page) {
  await expect.poll(() => page.evaluate(() => window.radarMotionSamples.some((opacity) => opacity > 0 && opacity < 0.99))).toBe(true)
}

async function capture(page, name) {
  if (!recording) return
  await sleep(260)
  await page.screenshot({ path: `${recording}/${name}.png` })
}

try {
  const fixture = await session()
  const { page, emit } = fixture
  await page.goto(site + "/es/chats/peer")
  await expect(page.getByText(history.content)).toBeVisible()
  await watchMotion(page, history.content)
  await expect(page.getByRole("status", { name: "" }).filter({ hasText: historicalNotice.message })).toHaveCount(0)
  assert.equal(await page.evaluate(() => window.radarMotionSamples.some((opacity) => opacity < 0.99)), false)

  await watchMotion(page, fresh.content)
  await emit("new-message", fresh)
  await expect(page.getByText(fresh.content)).toHaveCount(1)
  await animated(page)
  await expect.poll(fixture.readRequests).toBe(1)
  await expect.poll(() => page.getByText(fresh.content).evaluate((el) => getComputedStyle(el.closest("[data-feedback]")).opacity)).toBe("1")
  await watchMotion(page, fresh.content)
  await emit("new-message", fresh)
  await sleep(250)
  await expect(page.getByText(fresh.content)).toHaveCount(1)
  assert.equal(await page.evaluate(() => window.radarMotionSamples.some((opacity) => opacity < 0.99)), false, JSON.stringify(await page.evaluate(() => window.radarMotionSamples)))

  const composer = page.getByPlaceholder(/un mensaje/)
  await composer.fill("Respuesta confirmada")
  await page.getByRole("button", { name: "Enviar mensaje" }).click()
  await expect(page.getByText("Enviando…")).toBeVisible()
  await watchMotion(page, "Respuesta confirmada")
  await expect(page.getByText("Enviando…")).toHaveCount(0)
  await animated(page)
  await expect(page.getByText("Respuesta confirmada")).toHaveCount(1)
  await capture(page, "01-chat")
  console.log("✓ El historial queda estático. Un mensaje recibido o confirmado entra una vez. Se muestra el estado de envío.")

  await page.goto(site + "/es/chats")
  await expect(page.getByText(peer.displayName, { exact: true })).toBeVisible()
  await expect(page.locator("nav").getByRole("button", { name: /^Chats$/ })).toBeVisible()
  fixture.setUnread(1)
  await emit("new-message", fresh)
  await expect(page.locator("nav").getByRole("button", { name: /1.*Chats/ })).toBeVisible()
  await emit("new-notification", historicalNotice)
  await expect(page.getByText(historicalNotice.message)).toHaveCount(0)
  await emit("new-notification", liveNotice)
  const dismiss = page.getByRole("button", { name: "Cerrar notificación" })
  await expect(dismiss).toBeVisible()
  await expect(page.getByRole("status").filter({ hasText: liveNotice.message })).toBeVisible()
  await capture(page, "02-notificacion")
  await dismiss.click()
  await expect(dismiss).toHaveCount(0)
  await emit("new-notification", liveNotice)
  await expect(dismiss).toHaveCount(0)

  await page.getByRole("button", { name: /Solicitudes/ }).click()
  await page.getByRole("button", { name: /Aceptar/ }).click()
  await expect(page.getByRole("status").filter({ hasText: "Conexión aceptada" })).toBeVisible()
  console.log("✓ El indicador usa mensajes pendientes. Las notificaciones históricas y duplicadas quedan en silencio. La aceptación se confirma.")

  await page.goto(site + "/es/events")
  const title = page.getByRole("button", { name: event.title })
  await title.click()
  const dialog = page.getByRole("dialog", { name: event.title })
  await expect(dialog).toBeVisible()
  await expect(dialog).toBeFocused()
  await capture(page, "03-evento-modal")
  await page.keyboard.press("Escape")
  await expect(title).toBeFocused()
  await expect(dialog).toHaveCount(0)
  const mark = page.getByRole("button", { name: "Me interesa", exact: true })
  await mark.click()
  await expect(mark).toBeDisabled()
  const unmark = page.getByRole("button", { name: "No me interesa" })
  await expect(unmark).toHaveAttribute("aria-pressed", "true")
  await capture(page, "04-evento-interes")
  await unmark.click()
  await expect(mark).toHaveAttribute("aria-pressed", "false")
  assert.equal(fixture.interestRequests(), 2)
  fixture.rejectInterest()
  await mark.click()
  await expect(page.getByRole("status").filter({ hasText: /actualizar tu interés/ })).toBeVisible()
  await expect(mark).toHaveAttribute("aria-pressed", "false")
  console.log("✓ El modal admite Escape y devuelve el foco. Marcar y quitar interés requieren confirmación. Los errores mantienen el estado previo.")

  await page.goto(site + "/es/radar")
  await page.getByRole("button", { name: /^Enviar sen?ñ?al$/i }).click()
  await page.getByRole("dialog").getByRole("textbox").fill("Hola Radar")
  await page.getByRole("dialog").getByRole("button", { name: /1\/dia|1\/día/ }).click()
  await expect(page.getByRole("dialog")).toHaveCount(0)
  await expect(page.getByRole("status").filter({ hasText: "Señal enviada" })).toBeVisible()
  await capture(page, "05-senal")
  console.log("✓ El envío de señal confirma el resultado real de la solicitud.")
  await fixture.context.close()

  const reduced = await session("reduce")
  await reduced.page.goto(site + "/es/chats/peer")
  await expect(reduced.page.getByText(history.content)).toBeVisible()
  await watchMotion(reduced.page, fresh.content)
  await reduced.emit("new-message", fresh)
  await expect(reduced.page.getByText(fresh.content)).toBeVisible()
  assert.equal(await reduced.page.evaluate(() => window.radarMotionSamples.some((opacity) => opacity < 0.99)), false)
  console.log("✓ Con movimiento reducido el mensaje aparece sin animación.")
  await reduced.context.close()

  const expoSite = process.env.RADAR_TEST_EXPO_URL
  if (expoSite) {
    const expo = await session("no-preference")
    await expo.page.goto(expoSite + "/chats/peer")
    await expect(expo.page.getByText(history.content)).toBeVisible()
    await expo.emit("new-message", fresh)
    await expect(expo.page.getByText(fresh.content)).toHaveCount(1)
    await expect.poll(expo.readRequests).toBe(1)
    await expo.page.getByPlaceholder(/un mensaje/).fill("Respuesta confirmada")
    await expo.page.getByRole("button", { name: "Enviar mensaje" }).click()
    await expect(expo.page.getByText("Enviando…")).toBeVisible()
    await expect(expo.page.getByText("Enviando…")).toHaveCount(0)
    await expect(expo.page.getByText("Respuesta confirmada")).toHaveCount(1)
    await capture(expo.page, "06-expo-chat")

    await expo.page.goto(expoSite + "/events")
    const expoTitle = expo.page.getByRole("button", { name: event.title })
    await expoTitle.click()
    await expect(expo.page.getByRole("button", { name: "Cerrar" })).toBeVisible()
    await capture(expo.page, "07-expo-evento")
    await expo.page.getByRole("button", { name: "Cerrar" }).click()
    await expect(expo.page.getByRole("button", { name: "Cerrar" })).toHaveCount(0)
    await expo.page.getByRole("button", { name: /^Me interesa/ }).click()
    await expect(expo.page.getByRole("button", { name: "No me interesa" })).toBeVisible()
    console.log("✓ Expo web recibe y envía mensajes, y confirma el interés desde la tarjeta.")
    await expo.context.close()
  }
} finally {
  await browser.close()
}
