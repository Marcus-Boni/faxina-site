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

const viewport = { width: 1440, height: 900 }

export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.spec.ts",
  outputDir: "qa/results",
  workers: 3,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  fullyParallel: true,
  timeout: 60_000,
  expect: { timeout: 15_000 },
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
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport } },
    { name: "webkit", use: { ...devices["Desktop Safari"], viewport } },
  ],
  webServer: {
    command: "pnpm dev",
    url: "http://localhost:4321",
    reuseExistingServer: true,
  },
})
