import assert from "node:assert/strict"
import { chromium, expect } from "@playwright/test"

const baseURL = process.env.RADAR_NEXT ?? "http://localhost:3000"
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })

try {
  for (const locale of ["es", "en"]) {
    for (const width of [320, 390, 768, 1280]) {
      const mobile = width < 768
      const page = await browser.newPage({
        baseURL,
        viewport: { width, height: 850 },
        hasTouch: mobile,
        reducedMotion: "reduce",
      })
      const errors = []
      page.on("pageerror", error => errors.push(error.message))
      await page.goto("/" + locale)
      await page.evaluate(() => document.fonts.ready)
      await expect(page.locator("h1")).toContainText(locale === "es" ? "cerca tuyo" : "near you")
      const nav = page.locator("header nav")
      await expect(nav.locator("a:visible")).toHaveCount(mobile ? 2 : 5)
      const card = page.locator("figure [role=status]")
      await expect(card).toContainText(locale === "es" ? "Costanera" : "waterfront")
      const buttons = page.locator("figure button")
      await expect(buttons).toHaveCount(4)
      await expect(buttons.nth(1)).toHaveAttribute("aria-pressed", "true")
      const messages = new Set()
      for (const button of await buttons.all()) {
        if (mobile) await button.tap()
        else await button.press("Enter")
        await expect(button).toHaveAttribute("aria-pressed", "true")
        await expect(page.locator('figure [aria-pressed="true"]')).toHaveCount(1)
        messages.add(await card.textContent())
        const box = await card.boundingBox()
        const caption = await page.locator("figcaption").boundingBox()
        assert(box.x >= 0 && box.x + box.width <= width && box.y + box.height < caption.y)
      }
      assert.equal(messages.size, 4)
      await expect(card).toContainText(locale === "es" ? "Música" : "Live music")
      if (!mobile) {
        for (const hash of ["como-funciona", "funcionalidades", "eventos"]) {
          await nav.locator(`a[href="#${hash}"]`).click()
          await expect(page.locator("#" + hash)).toBeInViewport()
        }
      }
      for (const target of ["login", "register"]) {
        const path = `/${locale}/${target}`
        await page.locator(`a[href="${path}"]`).click()
        await expect(page).toHaveURL(new URL(path, baseURL).href)
        await page.goBack()
      }
      assert.deepEqual(errors, [])
      console.log(locale, width, "OK")
      await page.close()
    }
  }
} finally {
  await browser.close()
}
