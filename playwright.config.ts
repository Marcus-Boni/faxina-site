import { defineConfig, devices } from "@playwright/test"

const chromium = {
  channel: "chromium",
  launchOptions: {
    args: [
      "--enable-gpu",
      "--ignore-gpu-blocklist",
      // Without a window Chromium falls back to software WebGL on Windows unless told otherwise.
      ...(process.platform === "win32" ? ["--use-angle=d3d11"] : []),
    ],
  },
}

// GitHub's machines have no graphics card: the 3D runs in software, a few frames per second.
const ci = Boolean(process.env.CI)

const viewport = { width: 1440, height: 900 }

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  outputDir: "qa/results",
  workers: ci ? 2 : 3,
  forbidOnly: ci,
  retries: ci ? 1 : 0,
  fullyParallel: true,
  timeout: ci ? 180_000 : 60_000,
  expect: { timeout: ci ? 60_000 : 15_000 },
  use: { baseURL: "http://localhost:4321" },
  projects: [
    { name: "desktop", use: { ...chromium, viewport } },
    {
      name: "phone",
      use: {
        ...chromium,
        viewport: { width: 390, height: 844 },
        hasTouch: true,
      },
    },
    {
      name: "firefox",
      use: {
        ...devices["Desktop Firefox"],
        viewport,
        // On Linux, Firefox has WebGL only with a window (the workflow gives it a virtual screen).
        headless: !ci,
        launchOptions: { firefoxUserPrefs: ci ? { "webgl.force-enabled": true } : {} },
      },
    },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport } },
  ],
  webServer: {
    // The build rewrites the CSS and the scripts: what goes live is what gets tested.
    command: ci ? "pnpm build && pnpm preview --port 4321" : "pnpm dev",
    url: "http://localhost:4321",
    timeout: 180_000,
    reuseExistingServer: true,
  },
})
