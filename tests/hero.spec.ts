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

/** The still the visitor sees, as "state-theme". */
const visibleStill = (page: Page) =>
  page.locator(".hero-still img").evaluateAll((images) =>
    images
      .filter((image) => getComputedStyle(image).display !== "none")
      .map((image) => `${image.dataset.state}-${image.dataset.theme}`),
  )

/** No live scene: the open drive as a picture, its items as a list, no dead button. */
async function expectStaticHero(page: Page) {
  await expect.poll(() => visibleStill(page)).toEqual([expect.stringMatching(/^preview-/)])
  await expect(page.locator(".hero-canvas")).toHaveCount(0)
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
  const answered = page.waitForResponse(GITHUB_API)
  await page.goto("/pt-br/")
  await answered
  await expect(page.getByTestId("download")).toHaveAttribute("href", /\/faxina-v\d+\.\d+\.\d+-windows-x64\.zip$/)
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  test("the page still downloads and shows the drive", async ({ page }) => {
    await page.goto("/")
    await expect(page.getByTestId("download")).toHaveAttribute("href", /\/faxina-v\d+\.\d+\.\d+-windows-x64\.zip$/)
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

  test("no WebGL gets the picture", async ({ page }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null
    })
    await page.goto("/")
    await expect(page.locator('.hero-stage[data-scene="off"]')).toBeAttached()
    await expectStaticHero(page)
  })

  test("a lost WebGL context falls back to the picture and the first numbers", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator('.hero-stage[data-scene="ready"]')).toBeAttached()
    await page.locator(".hero-control button").click()
    await expect(page.locator(".hero-disk-title")).toContainText("48.4 GB")
    await page.locator(".hero-canvas canvas").evaluate((canvas: HTMLCanvasElement) =>
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext(),
    )
    await expectStaticHero(page)
    await expect(page.locator(".hero-disk-title")).toContainText("27.5 GB")
  })
})
