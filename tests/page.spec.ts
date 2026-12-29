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
    const at = matchMedia("(width >= 64rem)").matches ? 0.3 : 0.4
    window.scrollTo({ top: element.getBoundingClientRect().top + scrollY - at * innerHeight, behavior: "instant" })
  })

test("every download point follows a newer release", async ({ page }) => {
  await answer(page, release("v99.0.0"))
  await page.goto("/")
  const section = page.locator("#download")
  await section.scrollIntoViewIfNeeded()
  await expect(page.getByTestId("version")).toHaveText("99.0.0")
  await expect(page.getByTestId("download")).toContainText("v99.0.0")
  await expect(section.locator(`a[href="${RELEASES}/download/v99.0.0/faxina-v99.0.0-windows-x64.zip"]`)).toHaveCount(2)
  await expect(section.locator(`a[href="${RELEASES}/download/v99.0.0/SHA256SUMS"]`)).toBeVisible()
  await expect(section.locator(`a[href="${RELEASES}/tag/v99.0.0"]`)).toBeVisible()
  await expect(section.locator(".command code")).toHaveText(
    "gh attestation verify faxina-v99.0.0-windows-x64.zip --repo Marcus-Boni/faxina",
  )
  await expect(section).toContainText("20.0 MB")
  // Nothing on screen still points to the release of the build.
  const links = await page.locator('a[href*="/releases/"]').evaluateAll((all: HTMLAnchorElement[]) => all.map((a) => a.href))
  expect(links.filter((href) => /\/v\d/.test(href) && !href.includes("v99.0.0"))).toEqual([])
})

test("a release with an installer offers it first, and the ZIP after", async ({ page }) => {
  const next = release("v99.0.0")
  const name = "faxina-v99.0.0-windows-x64-setup.exe"
  next.assets.push({ name, size: 12 * 1024 * 1024, browser_download_url: `${RELEASES}/download/v99.0.0/${name}` })
  await answer(page, next)
  await page.goto("/")
  await expect(page.getByTestId("download")).toHaveAttribute("href", `${RELEASES}/download/v99.0.0/${name}`)
  await expect(page.getByText("Installer, no administrator needed")).toBeVisible()
  const section = page.locator("#download")
  await section.scrollIntoViewIfNeeded()
  await expect(section.locator(`a[href$="${name}"]`)).toHaveCount(2)
  await expect(section.getByRole("link", { name: "Use it without installing (ZIP)" })).toHaveAttribute(
    "href",
    `${RELEASES}/download/v99.0.0/faxina-v99.0.0-windows-x64.zip`,
  )
  await expect(section).toContainText("12.0 MB")
  await expect(section).not.toContainText("There is no installer")
})

test("links that point outside the project never reach the page", async ({ page }) => {
  await answer(page, release("v99.0.0", "https://github.com.example.org/Marcus-Boni/faxina/releases"))
  await page.goto("/")
  const section = page.locator("#download")
  await section.scrollIntoViewIfNeeded()
  await expect(page.getByTestId("version")).toHaveText("99.0.0")
  // The address is rebuilt inside the project, and the checksums that cannot be trusted are left out.
  await expect(section.locator("a").first()).toHaveAttribute(
    "href",
    `${RELEASES}/download/v99.0.0/faxina-v99.0.0-windows-x64.zip`,
  )
  await expect(section.getByText("SHA256SUMS")).toHaveCount(0)
  expect(await page.content()).not.toContain("example.org")
})

test("the command is copied exactly as it is shown", async ({ page, context, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium lets a test read the clipboard")
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await answer(page, release("v99.0.0"))
  await page.goto("/pt-br/")
  const command = page.locator("#download .command")
  await command.scrollIntoViewIfNeeded()
  await expect(command.locator("code")).toContainText("v99.0.0")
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
  await expect(stage).toHaveAttribute("data-shot", "confirm")
  await expect(stage.locator(".hero-key")).toContainText("To free") // nothing is back before the cleanup
  await read(page, "clean")
  await expect(stage).toHaveAttribute("data-shot", "cleaning")
  // The drive and the text beside it stop at the same point of the cleanup.
  await expect(stage.locator(".hero-key b")).toHaveText("10.7 GB")
  await expect(page.locator('[data-chapter="clean"] b')).toHaveText("10.7 GB freed so far")
  await read(page, "report")
  await expect(stage).toHaveAttribute("data-shot", "cleaned")
  await expect(stage.locator(".hero-key")).toContainText("Back")
  await read(page, "preview")
  await expect(stage).toHaveAttribute("data-shot", "preview")
  await expect(stage.locator(".hero-key")).toContainText("up to 20.9 GB")
})

test("a page that opens in the middle of the story shows that point, not its start", async ({ page }) => {
  // A scene that replayed the cleanup would name its pieces on the way.
  await page.addInitScript(() => {
    const seen = window as unknown as { named: number }
    seen.named = 0
    new MutationObserver((changes) => {
      for (const { target } of changes)
        if ((target as Element).matches(".story-stage .hero-label"))
          seen.named = Math.max(seen.named, Number((target as HTMLElement).style.opacity))
    }).observe(document, { subtree: true, attributeFilter: ["style"] })
  })
  // The scene arrives late, after the visitor scrolled to the end.
  await page.route(/DiskScene/, async (route) => (await new Promise((done) => setTimeout(done, 1500)), route.continue()))
  await page.goto("/")
  await read(page, "report")
  await page.locator('.story-stage[data-scene="ready"]').waitFor({ state: "attached" })
  await page.waitForTimeout(500)
  expect(await page.evaluate(() => (window as unknown as { named: number }).named)).toBe(0)
})

test("whatever is in the middle of the screen, or at the end of the page, has finished coming in", async ({ page }) => {
  await page.goto("/")
  const { moving, supported, unfinished } = await page.evaluate(async () => {
    const moving = [...document.querySelectorAll<HTMLElement>("main > :not(.hero, .story) *")].filter(
      (element) => getComputedStyle(element).animationName.match(/-(in|up)$/),
    )
    const settled = (element: Element) => {
      const { opacity, transform, clipPath } = getComputedStyle(element)
      return opacity === "1" && /^(none|matrix\(1, 0, 0, 1, 0, 0\))$/.test(transform) && !/100%/.test(clipPath)
    }
    const frames = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    const late: string[] = []
    for (const element of moving) {
      element.scrollIntoView({ block: element.offsetHeight > innerHeight * 0.6 ? "start" : "center", behavior: "instant" })
      await frames()
      if (!settled(element)) late.push(`${element.tagName}.${element.className}: ${element.textContent?.slice(0, 40)}`)
    }
    scrollTo({ top: document.body.scrollHeight, behavior: "instant" })
    await frames()
    for (const element of moving) if (!settled(element)) late.push(`end of page: ${element.textContent?.slice(0, 40)}`)
    return { moving: moving.length, supported: CSS.supports("animation-timeline: view()"), unfinished: late }
  })
  expect(moving > 20).toBe(supported)
  expect(unfinished).toEqual([])
})

test("turning motion off keeps the reader in place", async ({ page }) => {
  await page.goto("/")
  await read(page, "clean")
  await page.locator('.story-stage[data-scene="ready"]').waitFor({ state: "attached" })
  const top = () => page.locator('[data-chapter="clean"]').evaluate((element) => element.getBoundingClientRect().top)
  const before = await top()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await expect(page.locator("html")).toHaveAttribute("data-motion", "reduced")
  await expect.poll(async () => Math.abs((await top()) - before)).toBeLessThan(3)
})

test("the theme chosen on another page is there when the visitor comes back", async ({ page }) => {
  await page.goto("/")
  const dark = await page.locator("html").evaluate((html) => html.classList.contains("dark"))
  await page.evaluate((next) => {
    localStorage.setItem("faxina:theme", next)
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))
  }, dark ? "light" : "dark")
  await expect.poll(() => page.locator("html").evaluate((html) => html.classList.contains("dark"))).toBe(!dark)
})

test("the keyboard can skip to the content and past the demo", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari leaves links out of the Tab order unless the system asks for them")
  await page.goto("/pt-br/")
  await page.keyboard.press("Tab")
  await expect(page.getByRole("link", { name: "Pular para o conteúdo" })).toBeFocused()
  const skip = page.getByRole("link", { name: "Pular a janela interativa" })
  await skip.focus()
  await page.keyboard.press("Enter")
  await expect(page.locator("#catalog")).toBeFocused()
})

test("after a click on plain text, Tab goes on from there", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari leaves buttons out of the Tab order unless the system asks for them")
  await page.goto("/")
  await page.locator(".safety p").first().click()
  await page.keyboard.press("Tab")
  await expect(page.locator(".cli .command-copy").first()).toBeFocused()
})

test("large text on a small phone never cuts the page", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await answer(page, release("v2027.1228.15304"))
  await page.goto("/")
  await page.addStyleTag({ content: "html { font-size: 125% }" })
  await expect(page.getByTestId("download")).toContainText("v2027")
  const cut = () =>
    page.evaluate(() =>
      [...document.querySelectorAll("body > header a, .hero-copy *, .download-panel *")]
        .filter((e) => !e.closest(".sr-only, code") && e.getBoundingClientRect().right > innerWidth + 1)
        .map((e) => `${e.tagName} ${e.textContent}`),
    )
  expect(await cut()).toEqual([])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
})

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } })

  test("the story is told with pictures", async ({ page }) => {
    await page.goto("/")
    const picture = page.locator(".story-still img").filter({ visible: true })
    for (const [chapter, shot] of [["analyze", "scanned"], ["confirm", "confirm"], ["clean", "cleaning"], ["report", "cleaned"]] as const) {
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
      await expect(page.locator("#download a").first()).toHaveAttribute("href", /-windows-x64(\.zip|-setup\.exe)$/)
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
