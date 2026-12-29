---
name: Faxina, the presentation site
description: Neutral precision surfaces where blue is strictly the space that comes back.
colors:
  dark:
    background: "#0a0a0a"
    sidebar: "#0f0f0f"
    surface: "#171717"
    elevated: "#262626"
    text: "#fafafa"
    muted: "#a3a3a3"
    blue-bar: "#3b82f6"
    blue-text: "#60a5fa"
    primary-button: "#2563eb"
    primary-foreground: "#ffffff"
    disk-used: "#6b6b6b"
    disk-free: "#303030"
    danger: "#ef4444"
    warning: "#f59e0b"
  light:
    background: "#ffffff"
    sidebar: "#fafafa"
    surface: "#ffffff"
    elevated: "#f5f5f5"
    border: "#e5e5e5"
    divider: "#ededed"
    text: "#0a0a0a"
    muted: "#525252"
    blue-bar: "#2563eb"
    blue-text: "#1d4ed8"
    primary-button: "#2563eb"
    primary-foreground: "#ffffff"
    disk-used: "#a3a3a3"
    disk-free: "#e2e2e2"
    danger: "#dc2626"
    warning: "#b45309"
rounded:
  default: "8px"
  sm: "6px"
  xs: "4px"
---

# Design System: Faxina Site (Base Constitution)

> **Status:** Seeded from Faxina v0.10.0 (`../faxina/DESIGN.md` and `crates/app/src/theme.rs`) and updated on 2026-12-28 with the system as built.

## Thesis

**Azul é o espaço que volta.** ("Blue is the space that comes back.")

The product and its site live in restrained, surgical neutrals — near-black and slate grays in dark mode, crisp white and cool neutral grays in light mode. Blue appears **only** on what is being reclaimed, the primary action, active selection, and keyboard focus. Looking at the blue means immediately seeing the gain.

## Visual Centerpiece

In the desktop app, the centerpiece is the **real-scale disk bar** (used, to reclaim in blue, free; and after cleaning, the reclaimed slice stays visible in blue as "Back / De volta") alongside the **Explore treemap** where blue marks what Clean up can remove.

On this presentation site, the 3D WebGL experience translates that exact physical truth into space: tactile, architectural storage geometry / disk sectors / cache blocks that scan, separate, preview, and convert heavy neutral clutter into clean reclaimed `#3b82f6` / `#2563eb` volume — grounded, engineering-grade, never cartoonish or cyberpunk neon.

## Color System (Locked to Faxina v0.10.0)

Defined in `src/styles/global.css` as CSS custom properties and Tailwind v4 `@theme inline` tokens:

| Role | Dark | Light | Token |
| --- | --- | --- | --- |
| Background | `#0a0a0a` | `#ffffff` | `--background` |
| Deep / Sidebar | `#0f0f0f` | `#fafafa` | `--sidebar` |
| Surface | `#171717` | `#ffffff` | `--surface` / `--card` |
| Elevated / Hover | `#262626` | `#f5f5f5` | `--surface-elevated` / `--secondary` |
| Border | `rgb(255 255 255 / 12%)` | `#e5e5e5` | `--border` |
| Divider | `rgb(255 255 255 / 8%)` | `#ededed` | `--divider` |
| Primary text | `#fafafa` | `#0a0a0a` | `--foreground` |
| Secondary text | `#a3a3a3` | `#525252` | `--muted-foreground` |
| Blue (bar / 3D reclaimed volume) | `#3b82f6` | `#2563eb` | `--brand-blue` / `--disk-reclaim` |
| Blue (inline text / links) | `#60a5fa` | `#1d4ed8` | `--brand-blue-text` |
| Primary button | `#2563eb` / `#ffffff` | `#2563eb` / `#ffffff` | `--primary` / `--primary-foreground` |
| Disk bar: in use | `#6b6b6b` | `#a3a3a3` | `--disk-used` |
| Disk bar: free | `#303030` | `#e2e2e2` | `--disk-free` |
| Danger (data loss / error) | `#ef4444` | `#dc2626` | `--destructive` |
| Warning / attention | `#f59e0b` | `#b45309` | `--warning` |

### Color Rules
- Text over blue always uses `--primary` (`#2563eb`) with `#ffffff` ink (5.2:1 contrast in both themes), never `--disk-reclaim` (`#3b82f6`).
- Color is never the sole signal: risk, data loss, and errors always carry text or an icon. Minimum contrast 4.5:1.
- Never introduce a second accent color (no purple, cyan, emerald, or rainbow gradients).

## Brand Mark

- Solid white broom tilted 45° inside a rounded `#2563eb` square.
- `public/brand/icon.svg`: detailed version with bristle cuts, for sizes `>= 32px`.
- `public/brand/icon-small.svg` (also `public/favicon.svg`): simplified silhouette with thicker handle for `< 32px`.
- Never place the broom inside a fake glow, never recolor it, and never replace it with emojis.

## Typography

- Self-hosted via `@fontsource*` or local font files only (zero Google Fonts CDN calls to honor Faxina's privacy posture).
- **Commissioner** for everything that is read, **Cascadia Mono** for code (approved by the owner on 2026-12-28 over Archivo + JetBrains Mono and Mona Sans + Geist Mono). Commissioner is the closest to the app's Segoe UI. The demo window alone uses the system font, as the app does. Display: weight 600, `-0.025em` tracking, `1.04` line height, at most `4.5rem`.
- **Mandatory numeric rule:** All sizes in GB/MB, versions, dates, and counts use `tabular-nums` (`font-variant-numeric: tabular-nums`), right-aligned in lists/tables. One approved exception: the label of the download button uses proportional digits, because Commissioner's tabular "1" splits the version at that size.
- Monospace exclusively for paths (`%APPDATA%\dev.faxina.app`), CLI commands (`faxina simulate`), SHA-256 hashes, and `gh attestation verify`.

## Shape & Surfaces

- Base radius: `8px` (`--radius`), `6px` small, `4px` xs. Inside the demo window, the app's own small parts keep their real radii (2 to 7px), and swatches use 2px.
- **Border OR shadow — never both.** Prefer crisp 1px borders (`--border`) and hairline dividers (`--divider`) over drop shadows.
- Lists are ruled rows with dividers, not repetitive card grids. Never nest cards inside cards.
- One clear blue primary button per screen/section viewport.

## Motion Grammar (Emil Kowalski + Faxina App)

- Curves already defined in `src/styles/global.css`:
  - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` (entrances, UI responses)
  - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` (on-screen morphing/movement)
  - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)` (drawers/sheets)
- Button press feedback: `scale(0.97)` on `:active`, `~120–160ms`.
- Hover states: color/border only, short, gated with `@media (hover: hover) and (pointer: fine)`.
- Disk bar & counters: non-bouncy, interruptible spring.
- Modals/dialogs: `scale(0.97) -> 1` + opacity (`~220ms`), exit slightly faster than enter. Never `scale(0)`.
- Keyboard-triggered actions (like `Ctrl+K` demo or instant tab jumps): zero sluggish animation.
- `prefers-reduced-motion: reduce`: drop spatial/3D motion cleanly; keep color and opacity transitions only; provide static high-res renders for 3D views.

## The 3D Drive

One model, `src/components/hero/DiskScene.tsx`, tells the whole story. It is the app's disk bar with depth, true to scale: 19 × 5 × 5 blocks stand for 475 GB, and the blue pieces have the volume of the items they name.

- Story values: -1 empty outline, 0 built and closed, 1 scanned, 2 open for review, 3 gathered for the question, 4 half cleaned, 5 cleaned and seen whole, 6 seen from the side as the app's own disk bar. The hero plays -1 → 2 once, and on to 5 when the visitor asks; in "How a cleanup runs" the page scroll sets the value, forwards and backwards. Nothing loops.
- The scan is a thin outline that crosses the drive, with no glow. A piece turns blue only after it passes, and leaves only after the visitor confirms. Pieces leave in the order of the run (`RUN` in `disk-model.ts`), and the text, the legend and the drive stop at the same number. What stays behind is an open blue volume with the gray blocks showing through its back wall: the space that came back.
- The pictures that stand in for the drive are photos of the live scene (`scripts/capture-hero.mjs`, `scripts/capture-og.mjs`). Retake them when the scene changes, and look at them: the script keeps the old ones when the page has an error, and a test refuses repeated pictures.
- Under 1024 px the story keeps the drive in a strip of 34% of the screen, above the text, and the names of the pieces lose their sizes: the list below has them.
- The opening builds the drive: 169 blocks fly into the empty outline, far end first, and the caches arrive last. A deleted cache breaks into cubes that scatter and vanish. Both flights are fixed functions of the story value (`flight.ts`), so scrolling back replays them exactly in reverse.
- Only the hero's drive answers the pointer: a drag turns it (it always comes back), and a cache under the pointer comes forward while the other names step back. It is decoration: the same facts are in the text and in the demo.
- In the story the camera travels beside the scan, turns a little at each chapter, and ends side-on, so the drive hands over to the bar at the top of the demo window.
- Below the story, `src/styles/motion.css` ties entrances to the scroll with CSS alone (`animation-timeline: view()`): titles unmask, the demo window stands up, the treemap is put together, the month bars grow. No support, reduced motion or print means everything is simply in place.
- `src/components/three/use-scene.ts` owns the life of a scene: it loads near the screen, draws only while the box and the tab are visible, and gives way to a still with reduced motion, no WebGL, a lost context or no JavaScript. Pixel ratio stops at 1.5.
- Stills and social cards are photographs of this scene (`scripts/capture-hero.mjs`, `scripts/capture-og.mjs`). The story has five per theme and width: scanned, preview, confirm, cleaning, cleaned. Take them again after changing the model, the light or the sample.

## Page Structure

Hero, how a cleanup runs, demo window, what it looks for, Explore with History and Checkup, what it will not do with the read-only command line, download, footer. Section headings are plain statements with no label above them. Every section is static HTML; React islands add the 3D, the demo, the copy buttons and the live release.

- **Sample drive:** every number on the page comes from one invented 475 GB drive (`disk-model.ts`, `demo-state.ts`, `sample-folders.ts`). Change them together. Wherever it appears, it is labelled as sample data.
- **Demo window:** follows the app's own selection rules and text, and never reads the visitor's computer.
- **Risk:** always in words. Amber and red only support the word.
- **Code in a sentence:** written between backticks in the copy, set by `InlineText.tsx`. A path breaks only after a backslash.
- **High contrast:** what is drawn only with color (bars, map, swatches) keeps its own color and gets an edge.
- **Command line block:** monospace, 1px border, a copy button that says when the copy worked or was refused.

## Hard Don'ts (Carried Over from Faxina v0.10.0 + Impeccable)

- No gradient text (`bg-clip-text text-transparent` headlines).
- No decorative glassmorphism (`backdrop-blur` cards for decoration).
- No neon/colored glow halos or purple/indigo "AI landing page" lighting.
- No small uppercase eyebrow pill above every section heading, and no `01 / 02 / 03` decorative chapter numbers.
- No giant vanity stat counters or invented numbers/testimonials.
- No emojis used as UI icons (use Lucide icons or custom crisp SVGs).
- No red alarm aesthetics trying to scare the user into downloading.
- No third-party fonts, analytics, or external scripts.
