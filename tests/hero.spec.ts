import { expect, test, type Page } from "@playwright/test"
import fallback from "../src/data/release-fallback.json" with { type: "json" }

const GITHUB_API = "https://api.github.com/**"

function release(tag: string, size: number) {
  const name = `faxina-${tag}-windows-x64.zip`
  const base = "https://github.com/Marcus-Boni/faxina/releases"
  return {
    tag_name: tag,
    html_url: `${base}/tag/${tag}`,
    draft: false,
    prerelease: false,
    published_at: "2027-01-15T12:00:00Z",
    assets: [{ name, size, browser_download_url: `${base}/download/${tag}/${name}` }],
  }
}

/** The stills that are really on screen (chosen, loaded and opaque), as "state-theme". */
const visibleStill = (page: Page) =>
  page.locator(".hero-still img").evaluateAll((images: HTMLImageElement[]) =>
    images
      .filter((image) => {
        const opacity = getComputedStyle(image.closest(".hero-still")!).opacity
        return getComputedStyle(image).display !== "none" && opacity === "1" && image.naturalWidth > 0
      })
      .map((image) => `${image.dataset.state}-${image.dataset.theme}`),
  )

/** Waits for the button first: each failed click makes Playwright scroll the page another way, and off-screen nothing draws. */
async function clean(page: Page) {
  const button = page.locator(".hero-control button")
  await expect(button).toBeVisible()
  await button.click()
}

/** No live scene: the open drive as a picture, its items as a list, no dead button. */
async function expectStaticHero(page: Page, theme = "dark") {
  await expect.poll(() => visibleStill(page)).toEqual([`preview-${theme}`])
  await expect(page.locator(".hero-stage .hero-canvas")).toHaveCount(0)
  await expect(page.locator(".hero-control button")).toBeHidden()
  const list = await page.locator(".hero-items").boundingBox()
  expect(list?.width).toBeGreaterThan(200)
}

test("the button follows a release newer than the build", async ({ page }) => {
  await page.route(GITHUB_API, (route) => route.fulfill({ json: release("v9.1.0", 20 * 1024 * 1024) }))
  await page.goto("/")
  const button = page.getByTestId("download")
  await expect(button).toContainText("v9.1.0")
  await expect(button).toHaveAttribute("href", /\/download\/v9\.1\.0\/faxina-v9\.1\.0-windows-x64\.zip$/)
  await expect(page.locator(".hero-copy")).toContainText("20.0 MB")
})

test("the button keeps the build's release when GitHub fails", async ({ page }) => {
  await page.route(GITHUB_API, (route) => route.fulfill({ status: 403, json: {} }))
  const served = await (await page.request.get("/pt-br/")).text()
  const href = served.match(/https:[^"&]+\/faxina-v\d+\.\d+\.\d+-windows-x64(?:\.zip|-setup\.exe)/)?.[0]
  expect(href).toBeTruthy()
  const answered = page.waitForResponse(GITHUB_API)
  await page.goto("/pt-br/")
  await (await answered).finished()
  await page.waitForTimeout(500) // room for a wrong update to land
  await expect(page.getByTestId("download")).toHaveAttribute("href", href!)
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the page still downloads and shows the drive", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByTestId("download")).toHaveAttribute("href", /\/faxina-v\d+\.\d+\.\d+-windows-x64(\.zip|-setup\.exe)$/)
    await expect(page.locator(".hero-control button")).toBeHidden()
    await expect(page.locator('.hero-still [data-state="preview"]').filter({ visible: true })).toHaveCount(1)
    expect((await page.locator(".hero-items").boundingBox())?.width).toBeGreaterThan(200)
  })
})

test.describe("live scene", () => {
  test.beforeEach(({ page }) =>
    page.route(GITHUB_API, (route) => route.fulfill({ json: release(fallback.tag, fallback.assetSizeBytes) })),
  )

  test("reduced motion gets the picture, even when turned on mid-visit", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto("/")
    await expect(page.locator('.hero-stage[data-scene="ready"]')).toBeAttached()
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expectStaticHero(page)
    await page.reload()
    await expectStaticHero(page)
  })

  test("turning reduced motion off brings the scene back", async ({ page }) => {
    const ready = page.locator('.hero-stage[data-scene="ready"]')
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await page.goto("/")
    await expect(ready).toBeAttached()
    await clean(page)
    await expect(page.locator(".hero-disk-title")).toContainText("48.4 GB")
    await page.emulateMedia({ reducedMotion: "reduce" })
    await expectStaticHero(page)
    await page.waitForTimeout(1_000) // the renderer drops its context half a second after it unmounts
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await expect(ready).toBeAttached()
    await expect(page.locator(".hero-control button")).toBeVisible()
    await expect(page.locator(".hero-disk-title")).toContainText("27.5 GB")
  })

  test("a visit that starts with reduced motion can turn the scene on", async ({ page, viewport }) => {
    await page.emulateMedia({ reducedMotion: "reduce" })
    await page.goto("/")
    await expectStaticHero(page)
    await page.emulateMedia({ reducedMotion: "no-preference" })
    await expect(page.locator('.hero-stage[data-scene="ready"]')).toBeAttached()
    // On wide screens the live labels replace the list.
    const list = await page.locator(".hero-items").boundingBox()
    if (viewport!.width >= 1024) expect(list?.width).toBe(1)
    else expect(list?.width).toBeGreaterThan(200)
  })

  test("no WebGL gets the picture", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
    await page.goto("/")
    await expect(page.locator('.hero-stage[data-scene="off"]')).toBeAttached()
    await expectStaticHero(page)
    await page.locator("#theme-toggle").click()
    await expectStaticHero(page, "light")
  })

  test("the drive answers the pointer: a cache comes forward, a drag turns it, and it comes back", async ({ page, viewport }) => {
    test.skip(viewport!.width < 1024, "needs a mouse and the labels")
    await page.goto("/")
    await expect(page.locator(".hero-control button")).toBeVisible()
    const canvas = page.locator(".hero-stage canvas")
    const label = page.locator('.hero-label[data-side="right"]').first()
    const place = async () => (await label.boundingBox())!
    const rest = await place()
    // Just inside the piece that the label points at.
    await page.mouse.move(rest.x - 25, rest.y + 10, { steps: 3 })
    await expect(label).toHaveAttribute("data-picked")
    await page.mouse.down()
    await page.mouse.move(rest.x - 225, rest.y + 10, { steps: 5 })
    await expect(canvas).toHaveCSS("cursor", "grabbing")
    await expect.poll(async () => Math.abs((await place()).x - rest.x)).toBeGreaterThan(40)
    await page.mouse.up()
    await page.mouse.move(5, 5)
    await expect(label).not.toHaveAttribute("data-picked")
    await expect.poll(async () => Math.abs((await place()).x - rest.x)).toBeLessThan(4)
  })

  test("a tapped cache stays forward until the next tap", async ({ page, hasTouch }) => {
    test.skip(!hasTouch, "needs a finger")
    await page.goto("/")
    await expect(page.locator(".hero-control button")).toBeVisible()
    const canvas = page.locator(".hero-stage canvas")
    await canvas.scrollIntoViewIfNeeded()
    const { x, y, width, height } = (await canvas.boundingBox())!
    await page.touchscreen.tap(x + width * 0.7, y + height * 0.55)
    await page.waitForTimeout(300)
    await expect(page.locator(".hero-label[data-picked]")).toHaveCount(1)
    await page.touchscreen.tap(x + width * 0.95, y + height * 0.05)
    await expect(page.locator(".hero-label[data-picked]")).toHaveCount(0)
  })

  test("a lost WebGL context falls back to the picture and the first numbers", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator('.hero-stage[data-scene="ready"]')).toBeAttached()
    await clean(page)
    await expect(page.locator(".hero-disk-title")).toContainText("48.4 GB")
    await page.locator(".hero-stage canvas").evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext(),
    )
    await expectStaticHero(page)
    await expect(page.locator(".hero-disk-title")).toContainText("27.5 GB")
  })
})
