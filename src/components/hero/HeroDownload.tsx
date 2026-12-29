import { DownloadIcon } from "lucide-react"
import { cn } from "cn"
import { buttonVariants } from "@/components/ui/button"
import { formatBytes, formatReleaseDate, GITHUB_REPO_URL, hasInstaller, type FaxinaRelease } from "@/lib/release"
import { useLatestRelease } from "@/lib/release-client"
import type { HeroCopy } from "@/i18n/hero"
import type { Locale } from "@/i18n/config"

interface HeroDownloadProps {
  initialRelease: FaxinaRelease
  locale: Locale
  copy: Pick<HeroCopy, "download" | "source" | "portable" | "installer" | "notes">
}

/** Server-rendered with the build-time release; upgrades itself if GitHub has a newer one. */
export function HeroDownload({ initialRelease, locale, copy }: HeroDownloadProps) {
  const release = useLatestRelease(initialRelease)
  const size = formatBytes(release.assetSizeBytes, locale)
  const date = formatReleaseDate(release.publishedAt, locale)

  return (
    <div className="flex flex-col gap-4 tabular-nums">
      <div className="flex flex-wrap gap-3">
        <a href={release.downloadUrl} className={cn(buttonVariants({ size: "xl" }), "max-sm:w-full")} data-testid="download">
          <DownloadIcon aria-hidden="true" />
          {/* The one exception to tabular digits (DESIGN.md): at this size they split "v0.1 0.0". */}
          <span className="proportional-nums">{copy.download.replace("{tag}", release.tag)}</span>
        </a>
        <a href={GITHUB_REPO_URL} className={cn(buttonVariants({ size: "xl", variant: "outline" }), "max-sm:hidden")}>
          {copy.source}
        </a>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
        <span>{hasInstaller(release) ? copy.installer : copy.portable}</span>
        {size && <span>{size}</span>}
        {date && <time dateTime={release.publishedAt}>{date}</time>}
        <a href={release.releaseUrl} className="text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-current">
          {copy.notes}
        </a>
      </p>
    </div>
  )
}
