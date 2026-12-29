// Captures the hero from a running server: node scripts/capture-hero.mjs <outDir> [route] [stage]
// route has no leading slash (e.g. pt-br/): Git Bash rewrites arguments that start with one.
// stage: preview (default), cleaned, or stills / story, which render the fallback images in src/assets/hero
// and src/assets/story from the live scenes (run both again after changing the scene,
// one after the other: writing the pictures reloads every open page).
// Every shot uses a fixed GitHub response, not the live API.
import { mkdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"
import { chromium } from "@playwright/test"
import sharp from "sharp"

const [outDir = "qa/hero", route = "", stage = "preview"] = process.argv.slice(2)
const origin = process.env.BASE ?? "http://localhost:4321"
const only = process.env.ONLY // e.g. ONLY=1440x900-dark

const fallback = JSON.parse(
  await readFile(new URL("../src/data/release-fallback.json", import.meta.url), "utf8"),
)
const release = {
  tag_name: fallback.tag,
  draft: false,
  prerelease: false,
  published_at: fallback.publishedAt,
  assets: [
    { name: fallback.assetName, size: fallback.assetSizeBytes, browser_download_url: fallback.downloadUrl },
  ],
}

const sizes = [
  [1440, 900],
  [390, 844],
]
const shots = sizes
  .flatMap(([width, height]) =>
    ["dark", "light"].map((theme) => ({ width, height, theme, name: `${width}x${height}-${theme}` })),
  )
  .filter((shot) => !only || shot.name === only)

await mkdir(outDir, { recursive: true })
const browser = await chromium.launch({
  channel: "chromium",
  args: [
    "--enable-gpu",
    "--ignore-gpu-blocklist",
    ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []),
  ],
})

// The scene writes the label opacity itself: 1 means the pieces are open.
const open = () => document.querySelector(".hero-label")?.style.opacity === "1"

// Written after every shot: a new file in src makes the dev server reload the open pages.
const stills = []
let failed = false
await Promise.all(
  shots.map(async ({ width, height, theme, name }) => {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: width < 600,
      deviceScaleFactor: width < 600 ? 2 : stage === "stills" || stage === "story" ? 1.5 : 1,
    })
    page.on("pageerror", (error) => {
      failed = true
      console.error(name, "page error:", error.message)
    })
    page.on("console", (message) => {
      if (message.type() === "error") {
        failed = true
        console.error(name, "console error:", message.text())
      }
    })
    await page.route("https://api.github.com/**", (r) => r.fulfill({ json: release }))
    await page.addInitScript((t) => localStorage.setItem("faxina:theme", t), theme)
    if (stage === "stills") {
      // Stop the page's own frames once the scene is up, to photograph the outline before it fills.
      await page.addInitScript(() => {
        const raf = window.requestAnimationFrame.bind(window)
        window.requestAnimationFrame = (callback) =>
          raf((time) => (window.__freeze ? window.__held.push(callback) : callback(time)))
        window.__held = []
        new MutationObserver(() => {
          if (!window.__opened && document.querySelector('.hero-stage[data-scene="ready"]'))
            window.__freeze = window.__opened = true
        }).observe(document, { subtree: true, attributes: true, attributeFilter: ["data-scene"] })
      })
    }
    await page.goto(`${origin}/${route}`)
    await page.locator('.hero-stage[data-scene="ready"]').waitFor({ state: "attached", timeout: 15_000 })
    if (stage === "story") {
      const theStage = page.locator(".story-stage")
      await theStage.scrollIntoViewIfNeeded()
      await page.locator('.story-stage[data-scene="ready"]').waitFor({ state: "attached", timeout: 15_000 })
      await page.addStyleTag({
        content: `html, body, .story-stage { background: transparent !important; border: 0 !important }
          .story-stage > :not(.hero-canvas), .story h2, .story-chapters { visibility: hidden !important }`,
      })
      for (const [chapter, state] of [["analyze", "scanned"], ["preview", "preview"], ["confirm", "confirm"], ["clean", "cleaning"], ["report", "cleaned"]]) {
        await page.evaluate(
          ([c, at]) => {
            const top = document.querySelector(`[data-chapter="${c}"]`).getBoundingClientRect().top
            window.scrollTo({ top: top + scrollY - at * innerHeight, behavior: "instant" })
          },
          [chapter, width < 600 ? 0.4 : chapter === "analyze" ? 0.1 : 0.3],
        )
        await page.waitForTimeout(2_000)
        // A photo of the element may scroll the page, which moves the story.
        const png = await page.screenshot({ clip: await theStage.boundingBox(), omitBackground: true })
        const file = path.join(outDir, `${state}-${theme}-${width < 600 ? "narrow" : "wide"}.webp`)
        stills.push([file, await sharp(png).webp({ quality: 82, alphaQuality: 90 }).toBuffer()])
      }
      console.log(name, "story ok")
      return
    }
    if (stage === "stills") {
      await page.addStyleTag({
        content: `html, body { background: transparent !important }
          body > header, .hero-copy, .hero-disk, .hero-label, .hero-key, .hero-still { visibility: hidden !important }
          .hero-canvas { transition: none !important }`,
      })
      const still = async (state) => {
        const png = await page.locator(".hero-stage").screenshot({ omitBackground: true })
        const file = path.join(outDir, `${state}-${theme}-${width < 600 ? "narrow" : "wide"}.webp`)
        stills.push([file, await sharp(png).webp({ quality: 82, alphaQuality: 90 }).toBuffer()])
      }
      await still("outline")
      await page.evaluate(() => {
        window.__freeze = false
        for (const callback of window.__held.splice(0)) requestAnimationFrame(callback)
      })
      await page.waitForFunction(open, null, { timeout: 15_000 })
      await still("preview")
      console.log(name, "stills ok")
      return
    }
    await page.waitForFunction(open, null, { timeout: 15_000 })
    if (stage === "cleaned") {
      await page.locator(".hero-control button").click()
      await page.waitForTimeout(2_600) // the two clean phases last 1.7 s
    }
    await page.waitForTimeout(600) // CSS fades
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    if (overflow > 0) {
      failed = true
      console.error(name, `horizontal overflow: ${overflow}px`)
    }
    await page.screenshot({ path: path.join(outDir, `${name}${stage === "cleaned" ? "-cleaned" : ""}.png`) })
    console.log(name, "ok")
  }),
)
await browser.close()
// A page with an error gives pictures of the error: keep the old ones.
if (failed) process.exitCode = 1
else await Promise.all(stills.map(([file, data]) => writeFile(file, data)))
