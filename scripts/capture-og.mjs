// Photographs the live 3D scene as the social card of each language: node scripts/capture-og.mjs
// Needs the dev server on 4321 (or ORIGIN). Writes public/og/<locale>.jpg.
import { mkdirSync } from "node:fs"
import { chromium } from "@playwright/test"

const origin = process.env.ORIGIN ?? "http://localhost:4321"
mkdirSync("public/og", { recursive: true })
const browser = await chromium.launch({ channel: "chromium" })
for (const [locale, route] of [["en", ""], ["pt-br", "pt-br/"]]) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
  await page.route("https://api.github.com/**", (r) => r.fulfill({ status: 403, json: {} }))
  await page.goto(`${origin}/${route}`)
  await page.addStyleTag({
    content: `
      astro-dev-toolbar, .hero-main .hero-copy > :not(h1), .hero-key, .hero-disk, .hero-label, header nav, header button, header a:not(:first-child) { display: none !important }
      html { overflow: hidden }
      header { position: absolute !important; inset: 24px auto auto 0 }
      .hero, .hero-main { height: 630px !important; min-height: 0 !important; padding: 0 !important; margin: 0 !important; display: block !important }
      .hero-copy { position: absolute !important; inset: 112px auto auto 0; z-index: 2; padding: 0 48px !important; max-width: none !important; width: 100% }
      .hero-copy h1 { font-size: 68px !important; line-height: 1.04 !important; max-width: none !important; margin: 0 !important }
      .hero-stage { position: absolute !important; inset: 210px 0 0 0 !important; width: 100% !important; height: 410px !important; margin: 0 !important }
      .hero-canvas { inset: 0 !important; width: 100% !important; height: 100% !important; margin: 0 !important; transform: none !important; mask: none !important }`,
  })
  await page.locator('.hero-stage[data-scene="ready"]').waitFor({ state: "attached", timeout: 15_000 })
  // Long enough for the scan and the opening to finish.
  await page.waitForTimeout(4500)
  await page.screenshot({ path: `public/og/${locale}.jpg`, type: "jpeg", quality: 90 })
}
await browser.close()
