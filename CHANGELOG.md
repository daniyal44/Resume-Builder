# Changelog

All notable changes are recorded here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.1.0] — 2026-11-12

Production-readiness pass: correctness, privacy, discoverability and the first automated test suite.
No breaking API changes; the resume JSON format is unchanged and backwards compatible.

### Fixed

- **Canonical origin.** Every canonical URL, OG/Twitter image URL, sitemap entry, robots sitemap line,
  `llms.txt` link and JSON-LD `@id` used `getownresume.netlify.app`, which returns HTTP 502. All 103 references
  now use the live origin `getyourownresume.netlify.app`. Social cards and search de-duplication were broken
  before this fix.
- **Soft 404s.** The `/*  /index.html  200` Netlify rule answered every unknown path with HTTP 200 and the app
  shell. Unknown paths now return a real 404 with the branded `404.html`.
- **Blank second page in every PDF export.** Templates forced `min-height: 1131px`, which is taller than A4
  (1122.5 px at 96 dpi). Print now uses content height via the shared `.resume-page` class.
- **Duplicate headings and landmarks.** Resume templates rendered `<h1>` for the candidate name and `<main>`
  for the body, so the editor and each dashboard thumbnail added competing H1s and nested mains. Templates now
  use neutral elements; dashboard thumbnails are `inert`.
- **Unsafe JSON import.** Imported backups were spread onto the model without validation, so an object where a
  string was expected could crash the preview, and unknown keys leaked into the data. All external input now
  passes `normalizeResumeData`.
- **Unguarded `localStorage`.** A blocked or full store threw from the theme initialiser and from every save.
  Storage now probes, validates stored entries and surfaces a failed save.
- **Form accessibility.** Icon-only buttons (delete entry, remove skill/interest/photo, colour swatches,
  template picker) had no accessible name; menus now close on Escape and expose `aria-haspopup`.
- `site.webmanifest` was served as `application/octet-stream`; it is now `application/manifest+json`.

### Changed

- **Autosave is debounced (400 ms)** and flushed on `pagehide`/`visibilitychange` instead of writing
  synchronously on every keystroke.
- **Live preview** measures its panel with `ResizeObserver` (and subtracts padding) instead of a
  `setTimeout` + window resize listener.
- Import success and failure use an in-app live-region notification instead of blocking `alert()` dialogs.
- Product copy no longer claims "AI": the importer is a deterministic parser. Title, OG tags, manifest and
  `llms.txt` now describe the actual behaviour, and the ATS copy distinguishes single- from two-column layouts.
- `apple-touch-icon.png` (180×180) and manifest PNG icons (192/512) are generated from `favicon.svg` — iOS
  ignores SVG touch icons.
- `package.json` is now `ownresume@1.1.0` with `engines`, `description`, `license`, `repository` and the new
  scripts `test`, `test:watch`, `typecheck`, `check:seo`, `icons` and `verify`.
- Vite 8.0.1 → 8.3.8 and zod 4.3.6 → 4.6.7 via `npm audit fix` (high-severity advisories); the full check
  suite was re-run afterwards.
- Netlify config pins `NODE_VERSION=22` and documents where headers/redirects live.
- `dist/` is no longer tracked in git (stale build artefacts had been committed).

### Added

- **Unit test suite** (Vitest, 29 tests) for the resume model, storage and PDF parser: `tests/`.
- **SEO validator** `scripts/validate-seo.mjs` (`npm run check:seo`): canonical origin, dead-origin regression,
  sitemap ↔ `dist/` mapping, unique titles, descriptions, canonical paths, JSON-LD parseability, robots, llms,
  manifest icons and real PNG bytes.
- **Icon generator** `scripts/generate-icons.mjs` using the Playwright Chromium already in devDependencies.
- **Content-Security-Policy, HSTS, COOP and a restrictive Permissions-Policy** in `public/_headers`, verified
  against the production build in Chromium.
- `isEvalSupported: false` for pdf.js — the vendor mitigation for CVE-2024-4367.
- Architecture, development, testing, deployment, performance, privacy and status documentation, plus this
  changelog.

### Removed

- Static `keywords` meta tag from the app head (ignored by search engines, only a spam signal).
- Committed build output (`dist/`) from the git index.
- Stale "AI resume builder" positioning from machine-readable files.

## [1.0.0] — 2025

- Initial public release: 8 A4 templates, guided editor, live preview, PDF import, JSON backup, PDF export,
  local-only storage, light/dark themes, four crawlable SEO pages.
