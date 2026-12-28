import { expect, test, type Page } from "@playwright/test"

const GITHUB_API = "https://api.github.com/**"
const RELEASES = "https://github.com/Marcus-Boni/faxina/releases"

function release(tag: string, base = RELEASES) {
  const name = `faxina-${tag}-windows-x64.zip`
  return {
    tag_name: tag,
    html_url: `${base}/tag/${tag}`,
    draft: false,
    prerelease: false,
    published_at: "2027-01-15T12:00:00Z",
    assets: [
      { name, size: 20 * 1024 * 1024, browser_download_url: `${base}/download/${tag}/${name}` },
      { name: "SHA256SUMS", size: 100, browser_download_url: `${base}/download/${tag}/SHA256SUMS` },
    ],
  }
}

const answer = (page: Page, json: object) => page.route(GITHUB_API, (route) => route.fulfill({ json }))

/** Puts a chapter where it is read, as a scroll would. */
const read = (page: Page, chapter: string) =>
  page.locator(`[data-chapter="${chapter}"]`).evaluate((element) => {
    const at = matchMedia("(width >= 64rem)").matches ? 0.3 : 0.55
    window.scrollTo({ top: element.getBoundingClientRect().top + scrollY - at * innerHeight, behavior: "instant" })
  })

test("every download point follows a newer release", async ({ page }) => {
  await answer(page, release("v0.11.0"))
  await page.goto("/")
  const section = page.locator("#download")
  await section.scrollIntoViewIfNeeded()
  await expect(page.getByTestId("version")).toHaveText("0.11.0")
  await expect(page.getByTestId("download")).toContainText("v0.11.0")
  await expect(section.locator(`a[href="${RELEASES}/download/v0.11.0/faxina-v0.11.0-windows-x64.zip"]`)).toHaveCount(2)
  await expect(section.locator(`a[href="${RELEASES}/download/v0.11.0/SHA256SUMS"]`)).toBeVisible()
  await expect(section.locator(`a[href="${RELEASES}/tag/v0.11.0"]`)).toBeVisible()
  await expect(section.locator("code")).toHaveText(
    "gh attestation verify faxina-v0.11.0-windows-x64.zip --repo Marcus-Boni/faxina",
  )
  await expect(section).toContainText("20.0 MB")
  // Nothing on screen still points to the release of the build.
  const links = await page.locator('a[href*="/releases/"]').evaluateAll((all: HTMLAnchorElement[]) => all.map((a) => a.href))
  expect(links.filter((href) => /\/v\d/.test(href) && !href.includes("v0.11.0"))).toEqual([])
})

test("links that point outside the project never reach the page", async ({ page }) => {
  await answer(page, release("v0.11.0", "https://github.com.example.org/Marcus-Boni/faxina/releases"))
  await page.goto("/")
  const section = page.locator("#download")
  await section.scrollIntoViewIfNeeded()
  await expect(page.getByTestId("version")).toHaveText("0.11.0")
  // The address is rebuilt inside the project, and the checksums that cannot be trusted are left out.
  await expect(section.locator("a").first()).toHaveAttribute(
    "href",
    `${RELEASES}/download/v0.11.0/faxina-v0.11.0-windows-x64.zip`,
  )
  await expect(section.getByText("SHA256SUMS")).toHaveCount(0)
  expect(await page.content()).not.toContain("example.org")
})

test("the command is copied exactly as it is shown", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test read the clipboard")
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await answer(page, release("v0.11.0"))
  await page.goto("/pt-br/")
  const command = page.locator("#download .command")
  await command.scrollIntoViewIfNeeded()
  await expect(command.locator("code")).toContainText("v0.11.0")
  await command.getByRole("button").click()
  await expect(command.getByRole("status")).toHaveText("Copiado")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await command.locator("code").innerText())
})

test("a refused copy says what to do instead", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { value: undefined }))
  await page.goto("/")
  const command = page.locator("#download .command")
  await command.scrollIntoViewIfNeeded()
  await expect(async () => {
    await command.getByRole("button").click()
    await expect(command.getByRole("status")).toHaveText("Select and copy", { timeout: 1000 })
  }).toPass()
})

test("scrolling runs the cleanup forwards and backwards", async ({ page }) => {
  await page.goto("/")
  const stage = page.locator(".story-stage")
  await read(page, "analyze")
  await expect(page.locator('.story-stage[data-scene="ready"]')).toBeAttached()
  await expect(stage).toHaveAttribute("data-shot", "scanned")
  await read(page, "confirm")
  await expect(stage).toHaveAttribute("data-shot", "preview")
  await read(page, "report")
  await expect(stage).toHaveAttribute("data-shot", "cleaned")
  await expect(stage.locator(".hero-key")).toContainText("Back")
  await read(page, "preview")
  await expect(stage).toHaveAttribute("data-shot", "preview")
  await expect(stage.locator(".hero-key")).toContainText("up to 20.9 GB")
})

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } })

  test("the story is told with pictures", async ({ page }) => {
    await page.goto("/")
    const picture = page.locator(".story-still img").filter({ visible: true })
    for (const [chapter, shot] of [["analyze", "scanned"], ["confirm", "preview"], ["report", "cleaned"]] as const) {
      await read(page, chapter)
      await expect(picture).toHaveCount(1)
      await expect(picture).toHaveAttribute("data-shot", shot)
      await expect.poll(() => picture.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
    }
    await expect(page.locator("canvas")).toHaveCount(0)
  })
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })

  for (const [route, headings] of [
    ["/", ["How a cleanup runs", "What it looks for", "See what takes up space", "What it will not do", "Download Faxina"]],
    ["/pt-br/", ["Como uma limpeza acontece", "O que ele procura", "Veja o que ocupa o disco", "O que ele não faz", "Baixe o Faxina"]],
  ] as const) {
    test(`${route} reads from top to bottom`, async ({ page }) => {
      await page.goto(route)
      for (const name of headings) await expect(page.getByRole("heading", { name, exact: true })).toBeVisible()
      await expect(page.locator("[data-chapter] h3").filter({ visible: true })).toHaveCount(5)
      await expect(page.locator("#download a").first()).toHaveAttribute("href", /-windows-x64\.zip$/)
      await expect(page.locator(".command-copy").filter({ visible: true })).toHaveCount(0)
    })
  }
})

test("both languages have the same sections, and link to each other", async ({ page }) => {
  const shape = () => page.locator("main h2, main h3").evaluateAll((all) => all.map((h) => h.tagName).join())
  await page.goto("/")
  const english = await shape()
  await page.getByRole("link", { name: "Português" }).first().click()
  await expect(page).toHaveURL(/\/pt-br\/$/)
  await expect(page.locator("html")).toHaveAttribute("lang", "pt-BR")
  await expect.poll(shape).toBe(english)
  await page.getByRole("link", { name: "English" }).first().click()
  await expect(page.locator("html")).toHaveAttribute("lang", "en")
})
