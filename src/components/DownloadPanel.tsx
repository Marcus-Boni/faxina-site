import { DownloadIcon } from "lucide-react"
import { cn } from "cn"
import { CommandLine } from "@/components/CommandLine"
import { InlineText } from "@/components/InlineText"
import { buttonVariants } from "@/components/ui/button"
import type { Locale } from "@/i18n/config"
import type { SiteCopy } from "@/i18n/site"
import { formatBytes, formatReleaseDate, hasInstaller, type FaxinaRelease } from "@/lib/release"
import { useLatestRelease } from "@/lib/release-client"

interface DownloadPanelProps {
  initialRelease: FaxinaRelease
  locale: Locale
  copy: SiteCopy["download"]
  copyLabels: SiteCopy["copy"]
}

/** Everything about the current release. Server-rendered from the build, upgraded if GitHub has a newer one. */
export function DownloadPanel({ initialRelease, locale, copy, copyLabels }: DownloadPanelProps) {
  const release = useLatestRelease(initialRelease)
  const size = formatBytes(release.assetSizeBytes, locale)
  const date = formatReleaseDate(release.publishedAt, locale)
  const installer = hasInstaller(release)

  return (
    <div className="download-panel">
      <div className="download-action">
        <a href={release.downloadUrl} className={cn(buttonVariants({ size: "xl" }), "max-sm:w-full")}>
          <DownloadIcon aria-hidden="true" />
          <span className="proportional-nums">{copy.button.replace("{tag}", release.tag)}</span>
        </a>
        <p><InlineText text={installer ? copy.leadInstaller : copy.lead} /></p>
        {release.zipUrl && (
          <p><a href={release.zipUrl} className="text-link">{copy.zip}</a></p>
        )}
        <p><InlineText text={installer ? copy.removeInstaller : copy.remove} /></p>
      </div>
      <dl className="download-facts">
        <div>
          <dt>{copy.version}</dt>
          <dd data-testid="version">{release.version}</dd>
        </div>
        <div>
          <dt>{copy.file}</dt>
          <dd>
            <a href={release.downloadUrl} className="text-link font-mono">{release.assetName}</a>
          </dd>
        </div>
        {size && (
          <div>
            <dt>{copy.size}</dt>
            <dd>{size}</dd>
          </div>
        )}
        {date && (
          <div>
            <dt>{copy.published}</dt>
            <dd>
              <time dateTime={release.publishedAt}>{date}</time>
            </dd>
          </div>
        )}
        {release.checksumsUrl && (
          <div>
            <dt>{copy.checksums}</dt>
            <dd>
              <a href={release.checksumsUrl} className="text-link font-mono">SHA256SUMS</a>
            </dd>
          </div>
        )}
        <div>
          <dt>{copy.notes}</dt>
          <dd>
            <a href={release.releaseUrl} className="text-link">{copy.notesLink.replace("{tag}", release.tag)}</a>
          </dd>
        </div>
      </dl>
      <div className="download-verify">
        <h3>{copy.unsignedTitle}</h3>
        <p>{copy.unsigned}</p>
        <CommandLine command={release.attestationCommand} copy={copyLabels} label="gh attestation verify" />
      </div>
    </div>
  )
}
