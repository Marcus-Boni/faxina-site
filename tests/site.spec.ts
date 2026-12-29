import { expect, test, type Page } from "@playwright/test"

const LATEST = "https://api.github.com/repos/Marcus-Boni/faxina/releases/latest"
const BASE = "https://github.com/Marcus-Boni/faxina/releases"
const NAME = "faxina-v99.0.0-windows-x64.zip"
const NEWER = {
  tag_name: "v99.0.0",
  html_url: `${BASE}/tag/v99.0.0`,
  draft: false,
  prerelease: false,
  published_at: "2027-01-15T12:00:00Z",
  assets: [
    { name: NAME, size: 20 * 1024 * 1024, browser_download_url: `${BASE}/download/v99.0.0/${NAME}` },
    { name: "SHA256SUMS", size: 100, browser_download_url: `${BASE}/download/v99.0.0/SHA256SUMS` },
  ],
}
const answer = (page: Page) => page.route("https://api.github.com/**", (route) => route.fulfill({ json: NEWER }))

test("the theme choice survives a reload and the switch of language", async ({ page }) => {
  await answer(page)
  await page.goto("/")
  const html = page.locator("html")
  await expect(html).toHaveClass(/dark/)
  await page.getByRole("button", { name: /theme/i }).click()
  await expect(html).not.toHaveClass(/dark/)
  await page.reload()
  await expect(html).not.toHaveClass(/dark/)
  await page.getByRole("navigation").getByRole("link", { name: "Português" }).click()
  await expect(page).toHaveURL(/\/pt-br\/$/)
  await expect(html).toHaveAttribute("lang", "pt-BR")
  await expect(html).not.toHaveClass(/dark/)
})

for (const [route, locale] of [["/", "en"], ["/pt-br/", "pt-br"]]) {
  test(`${locale} describes itself to search and social sites`, async ({ page, request }) => {
    await answer(page)
    await page.goto(route)
    const meta = (selector: string, name = "content") => page.locator(`head ${selector}`).getAttribute(name)
    expect(new URL((await meta('link[rel="canonical"]', "href"))!).pathname).toBe(route)
    expect(new URL((await meta('link[hreflang="en"]', "href"))!).pathname).toBe("/")
    expect(new URL((await meta('link[hreflang="pt-BR"]', "href"))!).pathname).toBe("/pt-br/")
    expect((await meta('meta[name="description"]'))!.length).toBeGreaterThan(50)
    const card = new URL((await meta('meta[property="og:image"]'))!)
    expect(card.pathname).toBe(`/og/${locale}.jpg`)
    expect((await request.get(card.pathname)).headers()["content-type"]).toBe("image/jpeg")
  })
}

test("the page asks nobody but GitHub, and logs no error", async ({ page, baseURL }) => {
  const outside = new Set<string>()
  const errors: string[] = []
  page.on("request", (request) => {
    if (/^http/.test(request.url()) && !request.url().startsWith(baseURL!)) outside.add(request.url())
  })
  page.on("pageerror", (error) => errors.push(error.message))
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()))
  await answer(page)
  await page.goto("/")
  await expect(page.locator(".hero-stage")).toHaveAttribute("data-scene", "ready")
  for (const section of await page.locator("main > *").all()) await section.scrollIntoViewIfNeeded()
  await page.getByRole("contentinfo").scrollIntoViewIfNeeded()
  expect([...outside]).toEqual([LATEST])
  expect(errors).toEqual([])
})

test("a newer release changes the page without moving it", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Only Chromium reports layout shifts")
  await page.addInitScript(() => {
    const seen = window as typeof window & { shift: number }
    seen.shift = 0
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries() as (PerformanceEntry & { value: number })[]) seen.shift += entry.value
    }).observe({ type: "layout-shift", buffered: true })
  })
  let release = () => {}
  const held = new Promise<void>((resolve) => (release = resolve))
  await page.route("https://api.github.com/**", async (route) => {
    await held
    await route.fulfill({ json: NEWER })
  })
  await page.goto("/")
  const button = page.locator(".hero-main").getByRole("link", { name: /Download v/ })
  await expect(button).not.toContainText("v99.0.0")
  release()
  await expect(button).toContainText("v99.0.0")
  await page.locator("#download").scrollIntoViewIfNeeded()
  await expect(page.locator("#download")).toContainText(`gh attestation verify ${NAME}`)
  expect(await page.evaluate(() => (window as typeof window & { shift: number }).shift)).toBeLessThan(0.05)
})

test("every stop of the Tab key is on screen and shows where it is", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari leaves links out of the Tab order unless the system asks for them")
  await answer(page)
  await page.goto("/")
  await expect(page.locator("astro-island:not([ssr]) .hero-stage")).toBeVisible()
  const stops = new Set<string>()
  const problems: string[] = []
  for (let i = 0; i < 90; i += 1) {
    await page.keyboard.press("Tab")
    const stop = await page.evaluate(() => {
      const element = document.activeElement
      if (!element || element === document.body || element.closest("astro-dev-toolbar")) return null
      const box = element.getBoundingClientRect()
      // A checkbox or a segmented control may draw the ring on itself or on the element around it.
      const ringed = [element, element.parentElement!].some((e) => {
        const style = getComputedStyle(e)
        return (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) >= 1) || style.boxShadow !== "none"
      })
      return {
        name: `${element.tagName} ${(element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 40)}`,
        ringed,
        seen: box.width > 0 && box.bottom > 0 && box.top < innerHeight,
      }
    })
    if (!stop) break
    stops.add(stop.name)
    if (!stop.ringed) problems.push(`no ring: ${stop.name}`)
    if (!stop.seen) problems.push(`off screen: ${stop.name}`)
  }
  expect(problems).toEqual([])
  expect(stops.size).toBeGreaterThan(25)
})

test("the demo answers at once under reduced motion", async ({ page }) => {
  await answer(page)
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.goto("/")
  await page.locator(".app-window").scrollIntoViewIfNeeded()
  await expect(page.locator("astro-island:not([ssr]) .app-window")).toBeVisible()
  await page.locator(".app-window").getByRole("button", { name: "20 GB" }).click()
  await expect(page.getByTestId("demo-blue")).toHaveText("25.1 GB")
  const moving = await page.locator(".app-window").evaluate((root) =>
    root.getAnimations({ subtree: true }).filter((a) => ((a.effect as KeyframeEffect | null)?.getKeyframes() ?? []).some((k) => k.transform && k.transform !== "none")).length,
  )
  expect(moving).toBe(0)
})
