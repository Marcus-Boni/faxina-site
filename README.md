# Faxina Site

[![Site](https://github.com/Marcus-Boni/faxina-site/actions/workflows/site.yml/badge.svg)](https://github.com/Marcus-Boni/faxina-site/actions/workflows/site.yml)

**[marcus-boni.github.io/faxina-site](https://marcus-boni.github.io/faxina-site/)**

![The Faxina page: a drive in gray, with the caches that can be deleted in blue](public/og/en.jpg)

Official presentation and download website for [Faxina](https://github.com/Marcus-Boni/faxina) — a native disk cleaner for developers on Windows, built with Rust and Rune.

English is served at `/` and Brazilian Portuguese at `/pt-br/`.

## Stack

- **Framework:** Astro 7 (static output, islands architecture) + React 19 + TypeScript (strict)
- **Styling & UI:** Tailwind CSS v4 + shadcn/ui (`base-nova`, Lucide icons) with 6 registries pre-configured in `components.json` (`@react-bits`, `@skiper-ui`, `@componentry`, `@kokonutui`, `@bklit`, `@animate-ui`)
- **3D & Motion:** Three.js + React Three Fiber + Drei, Motion. Scroll is the browser's own: one scroll engine, no smooth-scroll library
- **Testing & Quality:** ESLint 10, Prettier (Astro + Tailwind plugins), `astro check`, Node unit tests, Playwright (Chromium desktop/mobile, Firefox, WebKit)

## Commands

```powershell
pnpm install
pnpm dev                    # http://localhost:4321
pnpm build                  # Static build to dist/ (fetches latest GitHub Release at build time)
pnpm preview                # Preview dist/
pnpm typecheck              # astro check
pnpm lint                   # eslint .
pnpm test:unit              # Release parser & security unit tests
pnpm test:e2e               # Playwright cross-browser suite
pnpm check                  # Full typecheck + lint + unit tests + production build
```

Pictures taken from the live 3D scene (with `pnpm dev` running). Take them again after changing the model, the light or the sample data:

```powershell
node scripts/capture-hero.mjs src/assets/hero "" stills    # hero stills
node scripts/capture-hero.mjs src/assets/story "" story    # stills beside the chapters
node scripts/capture-og.mjs                                # social cards, one per language
```

## Automatic GitHub Release Sync

Every version badge, installer and `.zip` download links, file size, `SHA256SUMS` link, `gh attestation verify` command, and release notes reference comes automatically from `Marcus-Boni/faxina` GitHub Releases via a 3-layer strategy:

1. **Build-time fetch (`src/lib/release.ts`):** `getLatestRelease()` queries `https://api.github.com/repos/Marcus-Boni/faxina/releases/latest` during `astro build` (using `GITHUB_TOKEN` when available in CI), enforces strict stable SemVer (`vX.Y.Z`, rejecting drafts and prereleases) and a strict `https://github.com/Marcus-Boni/faxina/releases/` URL allowlist, and falls back to `src/data/release-fallback.json` if offline or rate-limited.
2. **Client-side live revalidation (`src/lib/release-client.ts`):** `useLatestRelease(initialRelease)` quietly checks the exact same GitHub Releases endpoint in the browser (cached 15 minutes in `sessionStorage`, zero layout shift) so visitors see a newly published version immediately even before the next static deploy.
3. **Daily rebuild (`.github/workflows/site.yml`):** Puts the new release in the static HTML. It can also be started by hand (`gh workflow run site.yml`). A deploy sets `REQUIRE_LIVE_RELEASE`, so it fails instead of publishing the saved fallback.

## Adding Registry Components

Six component registries are configured in `components.json`:

```powershell
pnpm dlx shadcn@latest add button
pnpm dlx shadcn@latest add @react-bits/SplitText-TS-TW
pnpm dlx shadcn@latest add @skiper-ui/skiper40
pnpm dlx shadcn@latest add @componentry/<name>
pnpm dlx shadcn@latest add @kokonutui/<name>
pnpm dlx shadcn@latest add @bklit/<name>
pnpm dlx shadcn@latest add @animate-ui/<name>
```

Before keeping any registry component, verify its license, `prefers-reduced-motion` support, bundle weight, and replace its styles with Faxina's tokens in `src/styles/global.css`.

## Project Structure

| Path | Purpose |
| --- | --- |
| `src/lib/release.ts` | Build-time GitHub Releases fetcher, SemVer & URL validator, formatting helpers |
| `src/lib/release-client.ts` | Browser live-sync hook (`useLatestRelease`) with 15-min `sessionStorage` cache |
| `src/data/release-fallback.json` | Offline fallback snapshot (seeded from real `v0.10.0` release data) |
| `src/styles/global.css` | Faxina v0.10.0 design tokens (dark & light) and motion curves |
| `src/components/hero/disk-model.ts`, `src/components/demo/demo-state.ts`, `src/lib/sample-folders.ts` | The one sample drive behind every number on the page. Change them together |
| `src/components/three/` | Life of a 3D scene: load near the screen, draw only while visible, fall back to a still |
| `src/i18n/hero.ts`, `site.ts`, `demo.ts` | All visitor-facing text, in both languages |
| `src/i18n/config.ts` | Bilingual routing (`en` / `pt-br`), `BASE_URL` and `hreflang` helpers |
| `src/hooks/use-prefers-reduced-motion.ts` | Live `prefers-reduced-motion` subscription hook |
| `src/assets/app/` | Real v0.10.0 desktop screenshots (`limpeza-dark.png`, `cleanup-light.png`) |
| `public/brand/` | Real v0.10.0 vector/raster brand marks (`icon.svg`, `icon-small.svg`, `icon.png`) |

## Deployment

Every push to `main` is checked, tested in four browsers, and published to GitHub Pages. Pull requests get the same tests and are not published.

To host it elsewhere, set `SITE_URL` to the whole public address, folder included. It feeds the links, canonical, `hreflang`, sitemap, and Open Graph URLs; the static files go to `dist/`:

```powershell
$env:SITE_URL="https://faxina.example"; pnpm build
```

A custom domain set in the repository's Pages settings is picked up by the next deploy, with no change here.

## License

[MIT](LICENSE)
