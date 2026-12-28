// Photographs every stop of the page: node scripts/capture-page.mjs <outDir> [route] [size-theme ...]
// e.g. node scripts/capture-page.mjs qa/page pt-br/ 1440x900-dark 390x844-light
// STOPS=chapters keeps only the story, STOPS=sections skips it. Uses the server in BASE (default: dev).
import { mkdir, readFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "@playwright/test"

const [outDir = "qa/page", route = "", ...shots] = process.argv.slice(2)
const origin = process.env.BASE ?? "http://localhost:4321"
const fallback = JSON.parse(await readFile(new URL("../src/data/release-fallback.json", import.meta.url), "utf8"))

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-gpu", "--ignore-gpu-blocklist", ...(process.platform === "win32" ? ["--use-angle=d3d11"] : [])],
})
let failed = false
const complain = (...words) => {
  failed = true
  console.error(...words)
}

await Promise.all(
  (shots.length ? shots : ["1440x900-dark", "390x844-dark"]).map(async (name) => {
    const [, w, h, theme] = name.match(/^(\d+)x(\d+)-(dark|light)$/)
    const [width, height] = [Number(w), Number(h)]
    const page = await browser.newPage({ viewport: { width, height }, hasTouch: width < 800, deviceScaleFactor: 1 })
    page.on("pageerror", (error) => complain(name, "page error:", error.message))
    page.on("console", (m) => m.type() === "error" && complain(name, "console error:", m.text()))
    await page.route("https://api.github.com/**", (r) =>
      r.fulfill({
        json: {
          tag_name: fallback.tag,
          published_at: fallback.publishedAt,
          assets: [{ name: fallback.assetName, size: fallback.assetSizeBytes, browser_download_url: fallback.downloadUrl }],
        },
      }),
    )
    await page.addInitScript((t) => localStorage.setItem("faxina:theme", t), theme)
    await page.goto(`${origin}/${route}`)
    const stops = await page.evaluate((only) => {
      const found = []
      if (only !== "sections")
        for (const c of document.querySelectorAll("[data-chapter]")) found.push([`story-${c.dataset.chapter}`, innerWidth < 1024 ? 0.4 : 0.3])
      if (only !== "chapters")
        for (const s of document.querySelectorAll("main > section:not(.story), main > .insights, body > footer"))
          found.push([s.className.split(" ")[0], 0])
      return found
    }, process.env.STOPS)
    for (const [i, [stop, at]] of stops.entries()) {
      const selector = stop.startsWith("story-") ? `[data-chapter="${stop.slice(6)}"]` : `.${stop}`
      const parts = await page.evaluate(
        ([s, a]) => {
          const box = document.querySelector(s).getBoundingClientRect()
          window.scrollTo({ top: box.top + scrollY - a * innerHeight, behavior: "instant" })
          return a ? 1 : Math.max(1, Math.ceil((box.height - 80) / innerHeight))
        },
        [selector, at],
      )
      for (let part = 0; part < parts; part += 1) {
        if (part) await page.evaluate(() => window.scrollBy({ top: innerHeight - 60, behavior: "instant" }))
        await page.waitForTimeout(at ? 1700 : 450)
        const file = `${name}-${String(i).padStart(2, "0")}-${stop}${parts > 1 ? `-${part + 1}` : ""}.jpg`
        await page.screenshot({ path: path.join(outDir, file), type: "jpeg", quality: 82 })
      }
    }
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    if (overflow > 0) complain(name, `horizontal overflow: ${overflow}px`)
    console.log(name, stops.length, "stops", await page.evaluate(() => document.documentElement.scrollHeight), "px tall")
  }),
)
await browser.close()
if (failed) process.exitCode = 1
