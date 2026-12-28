export type Locale = "en" | "pt-br"

export const DEFAULT_LOCALE: Locale = "en"
export const LOCALES: readonly Locale[] = ["en", "pt-br"]

export const LOCALE_META: Record<
  Locale,
  { htmlLang: string; hreflang: string; label: string; switchLabel: string }
> = {
  en: {
    htmlLang: "en",
    hreflang: "en",
    label: "English",
    switchLabel: "Português",
  },
  "pt-br": {
    htmlLang: "pt-BR",
    hreflang: "pt-BR",
    label: "Português (Brasil)",
    switchLabel: "English",
  },
}

/**
 * Joins a path cleanly with Astro's BASE_URL so links and assets keep working
 * whether the site is deployed at root (`/`) or under a subpath (`/faxina`).
 */
export function withBase(path: string): string {
  const base = import.meta.env.BASE_URL ?? "/"
  const normalizedBase = base.endsWith("/") ? base : `${base}/`
  const normalizedPath = path.replace(/^\/+/, "")
  return `${normalizedBase}${normalizedPath}`
}

export function localePath(locale: Locale, subPath = ""): string {
  const clean = subPath.replace(/^\/+/, "")
  if (locale === DEFAULT_LOCALE) {
    return withBase(clean)
  }
  return withBase(clean ? `${locale}/${clean}` : `${locale}/`)
}

export function alternateLocale(locale: Locale): Locale {
  return locale === "en" ? "pt-br" : "en"
}

export function absoluteUrl(path: string, site: URL | undefined): string {
  const origin = site ?? new URL("http://localhost:4321")
  return new URL(path, origin).toString()
}
