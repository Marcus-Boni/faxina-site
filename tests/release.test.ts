import assert from "node:assert/strict"
import test from "node:test"
import {
  compareSemver,
  formatBytes,
  formatReleaseDate,
  getFallbackRelease,
  getLatestRelease,
  isTrustedReleaseUrl,
  parseGitHubReleasePayload,
  parseSemver,
} from "../src/lib/release.ts"

test("parseSemver accepts strict stable versions and rejects invalid tags", () => {
  assert.deepEqual(parseSemver("v0.10.0"), [0, 10, 0])
  assert.deepEqual(parseSemver("1.2.3"), [1, 2, 3])

  for (const invalid of [
    "v0.10",
    "v0.10.0-rc.1",
    "v01.0.0",
    "v1.0.0/..",
    "v1.0.0.0",
    "v1.0.+1",
    "",
  ]) {
    assert.equal(parseSemver(invalid), null, `expected ${invalid} to be rejected`)
  }
})

test("compareSemver orders versions numerically", () => {
  assert.equal(compareSemver([0, 9, 0], [0, 10, 0]), -1)
  assert.equal(compareSemver([0, 10, 0], [0, 10, 0]), 0)
  assert.equal(compareSemver([1, 0, 0], [0, 10, 9]), 1)
})

test("isTrustedReleaseUrl allows only official Marcus-Boni/faxina release URLs", () => {
  assert.equal(
    isTrustedReleaseUrl(
      "https://github.com/Marcus-Boni/faxina/releases/download/v0.10.0/faxina-v0.10.0-windows-x64.zip",
    ),
    true,
  )
  assert.equal(
    isTrustedReleaseUrl("https://evil.example/Marcus-Boni/faxina/releases/tag/v1.0.0"),
    false,
  )
  assert.equal(
    isTrustedReleaseUrl("https://github.com/Marcus-Boni/faxina/releases/tag/v1.0.0/../evil"),
    false,
  )
})

test("parseGitHubReleasePayload validates stable release and extracts Windows zip", () => {
  const parsed = parseGitHubReleasePayload(
    {
      tag_name: "v0.11.0",
      name: "Faxina v0.11.0",
      draft: false,
      prerelease: false,
      published_at: "2027-01-10T12:00:00Z",
      body: "### Added\n\n- Something new.",
      assets: [
        {
          name: "faxina-v0.11.0-windows-x64.zip",
          size: 19_000_000,
          digest:
            "sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef",
          browser_download_url:
            "https://github.com/Marcus-Boni/faxina/releases/download/v0.11.0/faxina-v0.11.0-windows-x64.zip",
        },
        {
          name: "SHA256SUMS",
          size: 97,
          browser_download_url:
            "https://github.com/Marcus-Boni/faxina/releases/download/v0.11.0/SHA256SUMS",
        },
      ],
    },
    "github-live",
  )

  assert.ok(parsed)
  assert.equal(parsed.tag, "v0.11.0")
  assert.equal(parsed.version, "0.11.0")
  assert.equal(parsed.assetName, "faxina-v0.11.0-windows-x64.zip")
  assert.equal(
    parsed.attestationCommand,
    "gh attestation verify faxina-v0.11.0-windows-x64.zip --repo Marcus-Boni/faxina",
  )
  assert.equal(parsed.source, "github-live")
})

test("parseGitHubReleasePayload rejects drafts, prereleases and untrusted hosts", () => {
  assert.equal(
    parseGitHubReleasePayload(
      { tag_name: "v0.11.0", draft: true, prerelease: false, assets: [] },
      "github-live",
    ),
    null,
  )
  assert.equal(
    parseGitHubReleasePayload(
      { tag_name: "v0.11.0", draft: false, prerelease: true, assets: [] },
      "github-live",
    ),
    null,
  )

  const sanitized = parseGitHubReleasePayload(
    {
      tag_name: "v0.11.0",
      draft: false,
      prerelease: false,
      assets: [
        {
          name: "faxina-v0.11.0-windows-x64.zip",
          size: 18_000_000,
          browser_download_url: "https://attacker.example/malware.zip",
        },
      ],
    },
    "github-live",
  )
  assert.ok(sanitized)
  assert.equal(
    sanitized.downloadUrl,
    "https://github.com/Marcus-Boni/faxina/releases/download/v0.11.0/faxina-v0.11.0-windows-x64.zip",
  )
})

test("the installer comes first when the release has one, and the ZIP stays on offer", () => {
  const base = "https://github.com/Marcus-Boni/faxina/releases/download/v0.11.0/faxina-v0.11.0-windows-x64"
  const assets = [
    { name: "faxina-v0.11.0-windows-x64.zip", size: 1, digest: `sha256:${"a".repeat(64)}` },
    { name: "faxina-v0.11.0-windows-x64-setup.exe", size: 2, digest: `sha256:${"b".repeat(64)}` },
  ]
  const read = (files: unknown) =>
    parseGitHubReleasePayload({ tag_name: "v0.11.0", draft: false, prerelease: false, assets: files }, "github-live")
  const both = read(assets)
  assert.ok(both)
  assert.equal(both.downloadUrl, `${base}-setup.exe`)
  assert.equal(both.zipUrl, `${base}.zip`)
  assert.equal(both.assetSizeBytes, 2)
  assert.equal(both.sha256, "b".repeat(64))
  assert.match(both.attestationCommand, /-setup\.exe /)
  assert.equal(read(assets.slice(1))?.zipUrl, null)
  assert.equal(read(assets.slice(0, 1))?.zipUrl, null)
})

test("a release that carries the ZIP of another version is refused", () => {
  const files = (zip: string) => [{ name: zip, size: 1, browser_download_url: `https://github.com/Marcus-Boni/faxina/releases/tag/v0.1.0` }]
  const release = (zip: string) =>
    parseGitHubReleasePayload({ tag_name: "v0.12.0", draft: false, prerelease: false, assets: files(zip) }, "github-live")
  assert.equal(release("faxina-v0.11.0-windows-x64.zip"), null)
  assert.equal(
    release("faxina-v0.12.0-windows-x64.zip")?.downloadUrl,
    "https://github.com/Marcus-Boni/faxina/releases/download/v0.12.0/faxina-v0.12.0-windows-x64.zip",
  )
})

test("fallback release snapshot is valid and formatBytes formats per locale", () => {
  const fallback = getFallbackRelease()
  assert.equal(fallback.tag, "v0.10.0")
  assert.equal(fallback.source, "fallback")
  assert.equal(isTrustedReleaseUrl(fallback.downloadUrl), true)
  assert.match(formatBytes(fallback.assetSizeBytes, "en"), /17\.2 MB/)
  assert.match(formatBytes(fallback.assetSizeBytes, "pt-br"), /17,2 MB/)
})

test("release date is the same in every time zone", () => {
  assert.equal(formatReleaseDate("2026-12-28T23:59:00Z", "en"), "Dec 28, 2026")
  assert.equal(formatReleaseDate("2026-12-28T00:01:00Z", "en"), "Dec 28, 2026")
})

test("a deploy stops when GitHub does not give the release, instead of using the saved one", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("{}", { status: 403 }))
  process.env.REQUIRE_LIVE_RELEASE = "1"
  t.after(() => delete process.env.REQUIRE_LIVE_RELEASE)
  await assert.rejects(getLatestRelease(), /latest release/)
})
