// @ts-check

import react from "@astrojs/react"
import sitemap from "@astrojs/sitemap"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig } from "astro/config"

// The whole public address, folder included: https://owner.github.io/repo/ or a domain of its own.
const address = new URL(process.env.SITE_URL || "http://localhost:4321")

// https://astro.build/config
export default defineConfig({
  site: address.origin,
  base: address.pathname,
  i18n: {
    defaultLocale: "en",
    locales: ["en", "pt-br"],
    routing: {
      prefixDefaultLocale: false,
    },
  },
  vite: {
    plugins: [tailwindcss()],
  },
  integrations: [
    react(),
    sitemap({
      i18n: {
        defaultLocale: "en",
        locales: {
          en: "en",
          "pt-br": "pt-BR",
        },
      },
    }),
  ],
  devToolbar: { enabled: false },
})
