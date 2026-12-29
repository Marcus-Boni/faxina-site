import fallbackSnapshot from "../data/release-fallback.json" with { type: "json" }

export const GITHUB_OWNER = "Marcus-Boni"
export const GITHUB_REPO_NAME = "faxina"
export const GITHUB_REPO = `${GITHUB_OWNER}/${GITHUB_REPO_NAME}`
export const GITHUB_REPO_URL = `https://github.com/${GITHUB_REPO}`
export const RELEASES_PAGE_URL = `${GITHUB_REPO_URL}/releases`
export const LATEST_RELEASE_PAGE_URL = `${RELEASES_PAGE_URL}/latest`
export const LATEST_RELEASE_API_URL = `https://api.github.com/repos/${GITHUB_REPO}/releases/latest`

const TRUSTED_RELEASE_PREFIX = `${RELEASES_PAGE_URL}/`

export type ReleaseSource = "github-build" | "github-live" | "fallback"

export interface FaxinaRelease {
  tag: string
  version: string
  name: string
  publishedAt: string
  releaseUrl: string
  assetName: string
  assetSizeBytes: number
  downloadUrl: string
  /** The ZIP, when the main file is the installer. Releases up to v0.10.0 have only the ZIP. */
  zipUrl: string | null
  sha256: string | null
  checksumsUrl: string | null
  attestationCommand: string
  notes: string
  source: ReleaseSource
}

export interface GitHubReleaseAssetPayload {
  name?: unknown
  size?: unknown
  digest?: unknown
  browser_download_url?: unknown
}

export interface GitHubReleasePayload {
  tag_name?: unknown
  name?: unknown
  draft?: unknown
  prerelease?: unknown
  published_at?: unknown
  html_url?: unknown
  body?: unknown
  assets?: unknown
}

export type SemverTuple = readonly [major: number, minor: number, patch: number]

/**
 * Mirrors crates/app/src/update.rs: only strict stable SemVer tags (`vX.Y.Z` or `X.Y.Z`),
 * rejecting leading zeros, prerelease tags, and path-like characters.
 */
export function parseSemver(rawTagOrVersion: string): SemverTuple | null {
  const clean = rawTagOrVersion.startsWith("v") ? rawTagOrVersion.slice(1) : rawTagOrVersion
  const parts = clean.split(".")
  if (parts.length !== 3) return null

  const nums: number[] = []
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null
    if (part.length > 1 && part.startsWith("0")) return null
    const parsed = Number(part)
    if (!Number.isSafeInteger(parsed)) return null
    nums.push(parsed)
  }

  return [nums[0], nums[1], nums[2]] as const
}

export function compareSemver(a: SemverTuple, b: SemverTuple): -1 | 0 | 1 {
  for (let i = 0; i < 3; i += 1) {
    if (a[i] < b[i]) return -1
    if (a[i] > b[i]) return 1
  }
  return 0
}

/**
 * Never open or link to an arbitrary host coming from an API response.
 * Mirrors the security rule in crates/app/src/update.rs.
 */
export function isTrustedReleaseUrl(url: string): boolean {
  if (!url.startsWith(TRUSTED_RELEASE_PREFIX)) return false
  if (url.includes("..") || url.includes("\\")) return false
  try {
    if (decodeURIComponent(url).includes("..")) return false
    const parsed = new URL(url)
    return (
      parsed.href === url &&
      parsed.protocol === "https:" &&
      parsed.hostname === "github.com" &&
      parsed.pathname.startsWith(`/${GITHUB_REPO}/releases/`) &&
      !parsed.pathname.includes("..")
    )
  } catch {
    return false
  }
}

function extractSha256(digest: unknown): string | null {
  if (typeof digest !== "string") return null
  const normalized = digest.startsWith("sha256:") ? digest.slice("sha256:".length) : digest
  return /^[a-f0-9]{64}$/i.test(normalized) ? normalized.toLowerCase() : null
}

export function parseGitHubReleasePayload(
  payload: unknown,
  source: Exclude<ReleaseSource, "fallback">,
): FaxinaRelease | null {
  if (!payload || typeof payload !== "object") return null
  const data = payload as GitHubReleasePayload

  if (data.draft !== false || data.prerelease !== false) return null
  if (typeof data.tag_name !== "string") return null

  const semver = parseSemver(data.tag_name)
  if (!semver) return null

  const version = `${semver[0]}.${semver[1]}.${semver[2]}`
  const tag = `v${version}`
  const releaseUrl = `${RELEASES_PAGE_URL}/tag/${tag}`
  if (!isTrustedReleaseUrl(releaseUrl)) return null

  const rawAssets = Array.isArray(data.assets) ? (data.assets as GitHubReleaseAssetPayload[]) : []
  // The files of this very version: a release with an older one attached would announce one and deliver the other.
  const zipName = `faxina-${tag}-windows-x64.zip`
  const setupName = `faxina-${tag}-windows-x64-setup.exe`
  const zip = rawAssets.find((asset) => asset?.name === zipName)
  const setup = rawAssets.find((asset) => asset?.name === setupName)
  const main = setup ?? zip
  if (!main) return null
  const assetName = setup ? setupName : zipName
  const fileUrl = (name: string) => `${RELEASES_PAGE_URL}/download/${tag}/${name}`
  const downloadUrl = fileUrl(assetName)
  if (!isTrustedReleaseUrl(downloadUrl)) return null

  const checksumsAsset = rawAssets.find((asset) => asset?.name === "SHA256SUMS")
  const checksumsUrl =
    checksumsAsset &&
    typeof checksumsAsset.browser_download_url === "string" &&
    isTrustedReleaseUrl(checksumsAsset.browser_download_url)
      ? checksumsAsset.browser_download_url
      : null

  const assetSizeBytes =
    typeof main.size === "number" && Number.isFinite(main.size) && main.size > 0
      ? main.size
      : 0

  return {
    tag,
    version,
    name: typeof data.name === "string" && data.name.trim() ? data.name.trim() : `Faxina ${tag}`,
    publishedAt: typeof data.published_at === "string" ? data.published_at : "",
    releaseUrl,
    assetName,
    assetSizeBytes,
    downloadUrl,
    zipUrl: setup && zip ? fileUrl(zipName) : null,
    sha256: extractSha256(main.digest),
    checksumsUrl,
    attestationCommand: `gh attestation verify ${assetName} --repo ${GITHUB_REPO}`,
    notes: typeof data.body === "string" ? data.body.trim() : "",
    source,
  }
}

export function hasInstaller(release: FaxinaRelease): boolean {
  return release.assetName.endsWith("-setup.exe")
}

export function getFallbackRelease(): FaxinaRelease {
  return {
    ...fallbackSnapshot,
    source: "fallback",
  }
}

export function formatBytes(bytes: number, locale: "en" | "pt-br" = "en"): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return ""
  const mb = bytes / (1024 * 1024)
  const formatted = new Intl.NumberFormat(locale === "pt-br" ? "pt-BR" : "en-US", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  }).format(mb)
  return `${formatted} MB`
}

export function formatReleaseDate(isoDate: string, locale: "en" | "pt-br" = "en"): string {
  if (!isoDate) return ""
  const date = new Date(isoDate)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat(locale === "pt-br" ? "pt-BR" : "en-US", {
    dateStyle: "medium",
    // Same day on the build machine and in every browser, so hydration never mismatches.
    timeZone: "UTC",
  }).format(date)
}

let cachedBuildReleasePromise: Promise<FaxinaRelease> | null = null

/**
 * Build-time loader for Astro pages.
 * Memoized per build process so multi-locale builds only hit GitHub once,
 * and falls back cleanly to src/data/release-fallback.json when offline or rate-limited.
 * With REQUIRE_LIVE_RELEASE it fails instead, so a deploy never puts an older version back on the air.
 */
export function getLatestRelease(): Promise<FaxinaRelease> {
  if (cachedBuildReleasePromise) return cachedBuildReleasePromise

  cachedBuildReleasePromise = (async () => {
    const fallback = getFallbackRelease()
    const token =
      typeof process !== "undefined" ? (process.env.GITHUB_TOKEN ?? process.env.GH_TOKEN) : undefined

    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "faxina-site-build",
      "X-GitHub-Api-Version": "2022-11-28",
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`
    }

    try {
      const response = await fetch(LATEST_RELEASE_API_URL, {
        headers,
        signal: AbortSignal.timeout(5_000),
      })
      if (!response.ok) return fallback

      const payload: unknown = await response.json()
      const parsed = parseGitHubReleasePayload(payload, "github-build")
      if (!parsed) return fallback

      const parsedSemver = parseSemver(parsed.version)
      const fallbackSemver = parseSemver(fallback.version)
      if (parsedSemver && fallbackSemver && compareSemver(parsedSemver, fallbackSemver) < 0) {
        return fallback
      }

      return parsed
    } catch {
      return fallback
    }
  })().then((release) => {
    if (process.env.REQUIRE_LIVE_RELEASE && release.source === "fallback") {
      throw new Error("GitHub did not return a valid latest release: not building with the saved one.")
    }
    return release
  })

  return cachedBuildReleasePromise
}
