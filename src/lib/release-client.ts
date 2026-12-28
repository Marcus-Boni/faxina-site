import { useEffect, useState } from "react"
import {
  LATEST_RELEASE_API_URL,
  compareSemver,
  isTrustedReleaseUrl,
  parseGitHubReleasePayload,
  parseSemver,
  type FaxinaRelease,
} from "@/lib/release"

const STORAGE_KEY = "faxina:latest-release:v1"
const CACHE_TTL_MS = 15 * 60 * 1000

interface CachedReleaseEntry {
  fetchedAt: number
  release: FaxinaRelease
}

function readCachedRelease(): FaxinaRelease | null {
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<CachedReleaseEntry>
    if (
      typeof parsed.fetchedAt !== "number" ||
      Date.now() - parsed.fetchedAt > CACHE_TTL_MS ||
      !parsed.release ||
      !isTrustedReleaseUrl(parsed.release.downloadUrl) ||
      !isTrustedReleaseUrl(parsed.release.releaseUrl)
    ) {
      return null
    }
    return parsed.release
  } catch {
    return null
  }
}

function writeCachedRelease(release: FaxinaRelease): void {
  try {
    const entry: CachedReleaseEntry = { fetchedAt: Date.now(), release }
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(entry))
  } catch {
    // Private browsing or quota limits: ignore safely.
  }
}

function isNewerOrEqual(candidate: FaxinaRelease, current: FaxinaRelease): boolean {
  const nextVer = parseSemver(candidate.version)
  const currVer = parseSemver(current.version)
  if (!nextVer || !currVer) return false
  return compareSemver(nextVer, currVer) >= 0
}

/**
 * Queries the same public GitHub Releases endpoint that the Faxina desktop app checks on launch.
 * Never downgrades below the build-time snapshot and caches in sessionStorage for 15 minutes.
 */
export async function fetchLiveRelease(
  current: FaxinaRelease,
  signal?: AbortSignal,
): Promise<FaxinaRelease | null> {
  const cached = readCachedRelease()
  if (cached && isNewerOrEqual(cached, current)) {
    return cached
  }

  try {
    const response = await fetch(LATEST_RELEASE_API_URL, {
      headers: {
        Accept: "application/vnd.github+json",
      },
      signal,
    })
    if (!response.ok) return null

    const payload: unknown = await response.json()
    const live = parseGitHubReleasePayload(payload, "github-live")
    if (!live || !isNewerOrEqual(live, current)) return null

    writeCachedRelease(live)
    return live
  } catch {
    return null
  }
}

/**
 * Progressive enhancement hook for React download islands.
 * Renders the build-time release immediately (zero CLS) and quietly upgrades
 * if a newer stable release was published on GitHub after the last deploy.
 */
export function useLatestRelease(initialRelease: FaxinaRelease): FaxinaRelease {
  const [release, setRelease] = useState<FaxinaRelease>(initialRelease)

  useEffect(() => {
    const controller = new AbortController()
    let active = true

    void fetchLiveRelease(initialRelease, controller.signal).then((live) => {
      if (active && live && live.version !== initialRelease.version) {
        setRelease(live)
      }
    })

    return () => {
      active = false
      controller.abort()
    }
  }, [initialRelease])

  return release
}
