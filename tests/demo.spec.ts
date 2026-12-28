import { expect, test, type Page } from "@playwright/test"

test.beforeEach(({ page }) => page.route("https://api.github.com/**", (route) => route.fulfill({ status: 403, json: {} })))

async function openDemo(page: Page, route = "/") {
  await page.goto(route)
  const app = page.locator(".app-window")
  await app.scrollIntoViewIfNeeded()
  await expect(page.locator("astro-island:not([ssr]) .app-window")).toBeVisible()
  return app
}

test("a visitor picks, previews, confirms and reads the report", async ({ page }) => {
  const app = await openDemo(page)
  const blue = app.getByTestId("demo-blue")
  await expect(blue).toHaveText("20.9 GB")

  await app.getByRole("button", { name: "20 GB" }).click()
  await expect(blue).toHaveText("25.1 GB")
  await app.getByRole("checkbox", { name: /Old Claude Code chats/ }).check()
  await expect(app.getByTestId("demo-summary")).toHaveText("8 items · up to 28.3 GB")

  await app.getByRole("button", { name: "Preview cleanup" }).click()
  await expect(app.getByRole("heading", { name: "Nothing has been deleted yet" })).toBeFocused()
  await expect(app.getByText("uv cache prune")).toBeVisible()
  await expect(app.getByText("C:\\Users\\ana\\AppData\\Local\\Temp", { exact: true })).toBeVisible()

  await app.getByRole("button", { name: "Delete up to 28.3 GB" }).click()
  const question = app.getByRole("alertdialog")
  await expect(question).toContainText("This will not come back:")
  await expect(question).toContainText("Old Claude Code chats")
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused()

  await question.getByRole("button", { name: "Delete for good" }).click()
  await expect(app.getByRole("heading", { name: "28.3 GB back" })).toBeFocused()
  await expect(app).toContainText("Drive C: had 27.5 GB free and now has 55.8 GB.")
  await expect(blue).toHaveText("28.3 GB")
  await expect(app).toContainText("12 files were kept")

  await app.getByRole("button", { name: "Back to the list" }).click()
  await expect(app.getByRole("heading", { name: "55.8 GB free on drive C:" })).toBeVisible()
  await expect(app.getByText("Repeated Biome copies")).toHaveCount(0)

  await page.getByRole("button", { name: "Start over" }).click()
  await expect(blue).toHaveText("20.9 GB")
})

test("the other screens answer too", async ({ page }) => {
  const app = await openDemo(page, "/pt-br/")
  await app.getByRole("button", { name: "Explorar" }).click()
  await app.getByRole("button", { name: /^Local/ }).click()
  await app.getByRole("button", { name: "Mapa" }).click()
  await expect(app.getByRole("list", { name: "Mapa" })).toContainText("Docker")
  await app.getByRole("button", { name: "AppData" }).click()
  await expect(app.getByRole("list", { name: "Mapa" })).toContainText("Roaming")

  await app.getByRole("button", { name: "Histórico" }).click()
  await expect(app.getByRole("heading", { name: "26,4 GB devolvidos desde out 2026" })).toBeVisible()

  await app.getByRole("button", { name: "Check-up" }).click()
  await app.getByRole("button", { name: "Fazer check-up" }).click()
  await expect(app).toContainText("Os 20 processos do teste saíram da memória.")
})

test("the whole cleanup works from the keyboard", async ({ page, browserName }) => {
  test.skip(browserName === "webkit", "Safari leaves buttons out of the Tab order unless the system asks for them")
  const app = await openDemo(page)
  await app.getByRole("searchbox").focus()
  await page.keyboard.type("npm")
  await expect(app.getByRole("checkbox", { name: /Temporary files/ })).toHaveCount(0)
  const go = async (name: string | RegExp) => {
    const target = app.getByRole("button", { name })
    for (let i = 0; i < 40; i += 1) {
      if (await target.evaluate((element) => element === document.activeElement)) break
      await page.keyboard.press("Tab")
    }
    await expect(target).toBeFocused()
    await page.keyboard.press("Enter")
  }
  await go("Preview cleanup")
  await go(/^Delete up to/)
  await page.keyboard.press("Escape")
  await expect(app.getByRole("alertdialog")).toHaveCount(0)
  // Escape gives the focus back to the button that asked.
  await expect(app.getByRole("button", { name: /^Delete up to/ })).toBeFocused()
  await page.keyboard.press("Enter")
  await go("Delete for good")
  await expect(app.getByRole("heading", { name: "20.9 GB back" })).toBeFocused()
})

test("stopping leaves the rest on the list", async ({ page }) => {
  const app = await openDemo(page)
  await app.getByRole("button", { name: "Preview cleanup" }).click()
  await app.getByRole("button", { name: /^Delete up to/ }).click()
  await app.getByRole("button", { name: "Delete for good" }).click()
  await app.getByRole("button", { name: "Stop" }).click()
  await expect(app.getByRole("heading", { name: "Cleanup stopped" })).toBeVisible()
  await expect(app.getByText("Did not run").first()).toBeVisible()
})

test("nothing in the window is wider than the phone", async ({ page }) => {
  await page.setViewportSize({ width: 340, height: 740 })
  const app = await openDemo(page, "/pt-br/")
  for (const name of ["Limpeza", "Explorar", "Histórico", "Check-up"]) {
    await app.getByRole("button", { name, exact: true }).click()
    const wide = await app.evaluate((root) =>
      [root, ...root.querySelectorAll("*")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && !e.closest(".sr-only") && e.clientWidth > 0).map((e) => `${e.tagName}.${e.className} ${e.textContent} ${e.scrollWidth}>${e.clientWidth}`),
    )
    expect(wide, name).toEqual([])
  }
})

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false })
  test("the screenshot of the app stands in for the window", async ({ page }) => {
    await page.goto("/")
    await expect(page.locator(".demo-shot img")).toBeVisible()
    await expect(page.locator(".app-window")).toBeHidden()
  })
})
