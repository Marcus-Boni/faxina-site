import type { Locale } from "@/i18n/config"

/** Sizes as the app writes them: one decimal, whole MB under 1 GB, and "up to" only on estimates. */
export function sizeFormatter(locale: Locale, upTo: string) {
  const number = new Intl.NumberFormat(locale === "pt-br" ? "pt-BR" : "en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })
  return (gb: number, estimate = false) =>
    `${estimate ? `${upTo} ` : ""}${gb > 0 && gb < 1 ? `${Math.round(gb * 1024)} MB` : `${number.format(gb)} GB`}`
}
