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
  await expect(app.getByText("Gradle cache")).toHaveCount(0)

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
  await expect(app.getByRole("heading", { name: "26,3 GB devolvidos desde out 2026" })).toBeVisible()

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
  await app.getByRole("button", { name: "Stop" }).focus()
  await page.keyboard.press("Enter")
  await expect(app.getByRole("heading", { name: "Cleanup stopped" })).toBeVisible()
  await expect(app.getByText("Did not run").first()).toBeVisible()
  // The keyboard is still on the button that stopped it, now the way back.
  await expect(app.getByRole("button", { name: "Back to the list" })).toBeFocused()
})

test("select all changes only what the search shows", async ({ page }) => {
  const app = await openDemo(page)
  await expect(async () => {
    await app.getByRole("searchbox").fill("")
    await app.getByRole("searchbox").fill("uv")
    await expect(app.getByRole("checkbox", { name: /Temporary files/ })).toHaveCount(0, { timeout: 1000 })
  }).toPass()
  // The name is part of the target, not only the box.
  await app.getByRole("heading", { name: "Package managers" }).locator("label").click({ position: { x: 90, y: 18 } })
  await expect(app.getByTestId("demo-summary")).toHaveText("4 items · up to 16.4 GB")
  await app.getByRole("searchbox").fill("zzz")
  await expect(app.getByRole("status").filter({ hasText: "Nothing on the list matches." })).toBeVisible()
})

test("the question survives a double click, and Escape closes it after a click on its text", async ({ page }) => {
  const app = await openDemo(page)
  await app.getByRole("button", { name: "Preview cleanup" }).click()
  await app.getByRole("button", { name: /^Delete up to/ }).dblclick()
  const question = app.getByRole("alertdialog")
  await expect(question).toBeVisible()
  await expect(question.getByRole("button", { name: "Cancel" })).toBeFocused()
  await page.keyboard.press("Escape")
  await expect(question).toHaveCount(0)
  await app.getByRole("button", { name: /^Delete up to/ }).click()
  await question.getByText("Files do not go to the Recycle Bin").click()
  await page.keyboard.press("Escape")
  await expect(question).toHaveCount(0)
})

test("select all never takes what loses data", async ({ page }) => {
  const app = await openDemo(page)
  const windows = app.getByRole("checkbox", { name: "Select all: Windows" })
  await windows.click()
  await expect(app.getByRole("checkbox", { name: /^Temporary files/ })).not.toBeChecked()
  await windows.click()
  await expect(app.getByRole("checkbox", { name: /^Temporary files/ })).toBeChecked()
  await expect(app.getByRole("checkbox", { name: /^Recycle Bin/ })).not.toBeChecked()
  await expect(app.getByRole("heading", { name: "Windows", exact: true })).toBeVisible()
})

test("the window takes the keyboard only when the visitor uses it", async ({ page }) => {
  await openDemo(page)
  await page.waitForTimeout(500) // time enough for a wrong focus to show
  expect(await page.evaluate(() => document.activeElement?.tagName)).toBe("BODY")
})

test("the history counts what the visitor just cleaned", async ({ page }) => {
  const app = await openDemo(page)
  await app.getByRole("button", { name: "History" }).click()
  await expect(app).toContainText("If the pace continues")
  await app.getByRole("button", { name: "Clean up", exact: true }).click()
  await app.getByRole("button", { name: "Preview cleanup" }).click()
  await app.getByRole("button", { name: /^Delete up to/ }).click()
  await app.getByRole("button", { name: "Delete for good" }).click()
  await expect(app.getByRole("heading", { name: "20.9 GB back" })).toBeVisible()
  await app.getByRole("button", { name: "History" }).click()
  await expect(app.getByRole("heading", { name: "47.2 GB freed since Oct 2026" })).toBeVisible()
  await expect(app).not.toContainText("1.6 GB now")
  await expect(app).not.toContainText("If the pace continues")
})

test("the cleanup goes on while the visitor looks at another screen", async ({ page }) => {
  const app = await openDemo(page)
  await app.getByRole("button", { name: "Preview cleanup" }).click()
  await app.getByRole("button", { name: /^Delete up to/ }).click()
  await app.getByRole("button", { name: "Delete for good" }).click()
  await app.getByRole("button", { name: "Explore" }).click()
  await page.waitForTimeout(4200) // five steps and the report, 0.6 s each
  await app.getByRole("button", { name: "Clean up", exact: true }).click()
  await expect(app.getByRole("heading", { name: "20.9 GB back" })).toBeVisible({ timeout: 300 })
})

test("opening a folder moves the keyboard to its name", async ({ page }) => {
  const app = await openDemo(page)
  await app.getByRole("button", { name: "Explore" }).click()
  await app.getByRole("button", { name: /^Local/ }).focus()
  await page.keyboard.press("Enter")
  await expect(app.locator('[aria-current="location"]')).toBeFocused()
  await expect(app.locator('[aria-current="location"]')).toHaveText("Local")
})

test("a phone shows a useful piece of the list", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  const app = await openDemo(page, "/pt-br/")
  await app.getByRole("button", { name: "30 GB" }).click()
  expect(await app.locator(".app-scroll").evaluate((list) => list.clientHeight)).toBeGreaterThanOrEqual(250)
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
