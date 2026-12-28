# Faxina Site — Agent Instructions

- `brief/` and the project-local skills are kept out of this repository; the lines about them apply where they exist.
- Read `brief/PROMPT.md` in full before starting any design or implementation work, and re-read it after any context compaction.
- Read `PRODUCT.md`, `DESIGN.md`, and `brief/TOOLBOX.md` before writing UI code.
- The desktop application repository at `../faxina` is **read-only**. Do not modify files inside `../faxina`. Remember its local working tree may lag behind `origin/main`; always read release truth from git tag `v0.10.0` (or `origin/main`) and the public GitHub Releases API (`Marcus-Boni/faxina`).
- Project-local 3D, motion, and workflow skills from `MengTo/Skills` are installed locally in `.agents/skills/` and `.claude/skills/`. Combine them with the user's global skills (`impeccable`, `ui-ux-pro-max`, `emil-design-eng`, `improve-animations`, `gestures`, `web-design-guidelines`) following the authority table in `brief/PROMPT.md`.
- Package manager: **pnpm**. Never hardcode version numbers or download links — always consume `getLatestRelease()` (`src/lib/release.ts`) and `useLatestRelease()` (`src/lib/release-client.ts`).
- Every push to `main` is tested and goes live (`.github/workflows/site.yml`). Commit locally as you like; push, open PRs, or deploy only when the user explicitly asks.
