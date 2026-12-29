# Product

<!-- impeccable:product-schema 1 -->
<!-- Extracted from Faxina v0.10.0 (Marcus-Boni/faxina) PRODUCT.md, README.md, README.pt-BR.md, CHANGELOG.md, and source code. -->

## Platform

web (static presentation & download site for a native Windows 11 desktop application)

## Users

Software developers on Windows 11 whose SSD fills up with build and tool caches every week — Node (`npm`, `pnpm`, `bun`), Python (`uv`, `pip`, Poetry, `.venv`), Rust (`cargo`, `target`, `rustup`), Docker, Android SDK/emulators, NuGet, Gradle, Cypress, Electron, VS Code, browsers, and AI coding agents. They arrive skeptical of "PC cleaner" bloatware, with low disk space and little patience, wanting to know in 10 seconds whether Faxina is safe, real, native, and worth downloading.

## Product Purpose

**Faxina** is a free, open-source (MIT), native Windows disk cleaner built with Rust and Rune. It finds the caches developer tools leave behind, explains in plain language what each item costs to rebuild, previews every exact path and command before touching disk, and deletes only what the user explicitly confirms.

This website presents Faxina and serves as its official download and trust hub. Success is a developer understanding the safety model and capabilities in seconds, inspecting how the app works, verifying provenance if they wish, and downloading the latest release automatically synced from GitHub Releases.

## Positioning

Faxina is the opposite of scammy "PC booster" cleaners:
- **Zero fear-mongering, zero fake promises:** Never claims to "speed up Windows" or "free RAM".
- **Preview-first safety:** Always follows **Analyze → Preview (exact paths & commands) → Confirm → Clean → Report**. Nothing is deleted without showing it first.
- **Physical truth:** Real on-disk bytes; hard links count once; estimates always say "up to" / "até".
- **Native and quiet:** Built with Rust + Rune, an installer that needs no administrator or a portable ZIP, no background service, no system tray resident, no telemetry. Works offline; the only network request the app ever makes is a single optional check against `api.github.com/repos/Marcus-Boni/faxina/releases/latest` at startup (toggleable in Settings).

## Operating Context

- **App repository:** `https://github.com/Marcus-Boni/faxina` (MIT license, current latest release `v0.10.0`).
- **Distribution:** Installer (`faxina-vX.Y.Z-windows-x64-setup.exe`, from the release after v0.10.0; per user, no administrator) and portable ZIP (`faxina-vX.Y.Z-windows-x64.zip`, ~17.2 MB, statically linked CRT) + `SHA256SUMS` + GitHub Build Provenance Attestation (`gh attestation verify`). The page offers the installer when the release has one, and the ZIP otherwise.
- **Honest Windows caveat:** The binary is not code-signed yet, so Windows SmartScreen may show a warning on first run. The site must state this plainly and surface the `gh attestation verify` / `SHA256SUMS` verification steps.
- **Automatic release sync on this site:** Build-time fetch (`src/lib/release.ts`) + progressive browser revalidation (`src/lib/release-client.ts`) against `https://api.github.com/repos/Marcus-Boni/faxina/releases/latest`, plus CI workflow (`.github/workflows/sync-release.yml`) for automatic rebuilds when a new release is published.
- **Languages:** English at `/` and Brazilian Portuguese at `/pt-br/` with identical content and `hreflang` links. (Owner can flip default locale if desired.)
- **Hosting:** Undecided static host; all paths and assets must work at root (`/`) or under a subpath (`BASE_URL`), with `SITE_URL` supplying the full canonical origin.

## Capabilities and Constraints (Verified in Faxina v0.10.0)

1. **Clean up (`Limpeza`, `Ctrl+1`):**
   - 9 groups: Windows/System, Package managers (`npm`, `pnpm`, `bun`, `uv`, `pip`, Poetry, `cargo`, NuGet, Gradle, Cypress, Electron/electron-builder), Idle projects (`node_modules`, `target`, `.venv`/`venv` next to lock files — never uncommitted work), Editors, Browsers & Playwright agent browsers, Containers (Docker + virtual disk size guidance), AI tools & Ollama models, Mobile (Android SDK, emulators, system images), and **Worth a look / Vale a pena olhar** (program folders > 100 MB untouched for 90 days — info only, never auto-deleted).
   - 3 risk tiers (`Safe`, `Rebuild`, `Loss`): only `Safe` comes preselected; `Loss` (e.g. Recycle Bin, chat histories, offline app data) is NEVER preselected and excluded from "select all" and space goals.
   - Smart selection: **Quick**, **Same as last time**, and **Space goal (10 / 20 / 30 GB on C:)** on one sticky row. Search (`Ctrl+F`), sort, hide groups, compact view, and per-drive disk bars.
   - Shows which open app holds an item inline (`Close first: Microsoft Edge`), lets you re-check in Preview (`Ctrl+R`), keeps locked files untouched during deletion, and offers `Retry what is left` / `Back to list` in the Report.
2. **Explore (`Explorar`, `Ctrl+2`):**
   - Largest folders as list or interactive treemap, plus loose files filter.
   - Blue highlights what Clean up offers to reclaim (`up to X can be cleaned`), linking straight into Clean up filtered to that folder.
   - Optional elevated turbo NTFS MFT scan via a short-lived helper process that only reads and exits.
3. **History (`Histórico`, `Ctrl+3`):**
   - Monthly space returned, recurring caches, fastest-growing items, and drive-full projection (requires ≥5 days of analysis over 2 weeks; ignores one-off spikes; resets after cleanup). Stored strictly locally in `%APPDATA%\dev.faxina.app`.
4. **Checkup (`Check-up`, `Ctrl+4`):**
   - Detects a real Windows zombie-process memory leak defect (invisible in Task Manager) by spawning and checking 20 tiny self-processes, without admin rights and without closing any user app.
   - Groups live memory usage by parent application tree (plus WSL reclaim guide) and lists startup apps with memory usage, linking to Windows Settings. Strictly read-only.
5. **Settings & Productivity (`Ajustes`, `Ctrl+5`, `Ctrl+K`):**
   - Protected folders (checked at analysis, preview, and deletion time), idle-day limits per project folder, custom git-ignored folder rules (e.g. `obj` next to `*.csproj`), npm/pip cache relocation guide to another drive, undo for removed rules/folders, version status check toggle, dark/light & Windows high-contrast support, PT-BR/EN switcher, and `Ctrl+K` command palette (every action except deleting).
6. **Read-only CLI:**
   - `faxina list [--json]` and `faxina simulate [items] [--json]` — inspects and previews using the same settings and protected folders, and **never deletes**. Cleaning always happens in the window.

## Brand Commitments

- **Name:** Faxina (*Portuguese for a thorough house cleaning*).
- **Mark:** Solid white broom tilted 45° inside a rounded `#2563eb` square (`public/brand/icon.svg` for ≥32px with bristle cuts; `public/brand/icon-small.svg` for <32px). Never redraw or distort the logo.
- **Visual thesis:** **"Azul é o espaço que volta."** Neutral black/grays everywhere; blue appears only for reclaimed space, primary actions, selection, and focus.
- **Privacy mirror:** Because Faxina sends zero telemetry, this website also loads zero third-party fonts, trackers, or analytics scripts. The only client network request is the same single public GitHub Releases latest check (`api.github.com/repos/Marcus-Boni/faxina/releases/latest`).

## Evidence on Hand

- Faxina v0.10.0 source repository (`../faxina`, tag `v0.10.0`), `README.md`, `README.pt-BR.md`, `CHANGELOG.md`, `PRODUCT.md`, `DESIGN.md`.
- Real application screenshots in `src/assets/app/limpeza-dark.png` and `src/assets/app/cleanup-light.png` (from tag `v0.10.0`).
- Live GitHub Releases API for `Marcus-Boni/faxina`.
- **No testimonials, press logos, user counts, or fake benchmarks exist.** Never invent any.

## Product Principles

1. **Clarity over hype:** Every claim traces back to Faxina v0.10.0's real code and README — include limits and caveats honestly.
2. **Show the gain in blue:** Make the disk-bar / reclaimed-space transformation tangible before asking for a download.
3. **Graceful without 3D, motion, or JS:** Full copy, release info, download link, and verification command remain completely usable with reduced motion, WebGL disabled, or JavaScript disabled.
4. **Every demo is labeled as a demo:** Any interactive UI simulation or sample GB numbers must clearly indicate illustrative sample data.

## Accessibility & Inclusion

- WCAG AA contrast (≥4.5:1 for text, ≥3:1 for UI controls).
- Full keyboard operability with visible focus rings.
- Live reaction to `prefers-reduced-motion` changes during a visit.
- Lighthouse mobile accessibility ≥ 95, LCP ≤ 2.5s, CLS ≤ 0.05.
