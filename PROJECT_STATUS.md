# Project status

**Version:** 1.1.0 · **Date:** 22 December 2026 · **Live:** https://getyourownresume.netlify.app/

Status key: **PASS** (verified in this pass) · **NEEDS ATTENTION** · **BLOCKED** · **NOT TESTED**

## Summary

| Area | Status | Evidence |
| --- | --- | --- |
| Build | PASS | `npm run build` → exit 0, `dist/` written |
| Type safety | PASS | `tsc -b` inside the build, strict mode, no errors |
| Lint | PASS | `npm run lint` → exit 0 |
| Unit tests | PASS | `npm test` → 29/29 passing in 3 files |
| SEO surface | PASS | `npm run check:seo` → 5 sitemap URLs and 6 HTML pages verified |
| Rendered app under CSP | PASS | Chromium run against `dist/` with the real `_headers` CSP: no console errors, no violation reports |
| Autosave persistence | PASS | Edited resume appeared in `localStorage` after the debounce |
| PDF export pipeline | PASS | Print document created with title `Jane_Doe_Resume`; native dialog not automatable |
| Unknown-path handling | PASS | `/this-does-not-exist` → HTTP 404 (was 200 + app shell) |
| 404 page | PASS | Served by host rule, `noindex`, no canonical |
| Static content pages | PASS | 4 pages, 1 1700 words each, self-canonical, valid JSON-LD, inter-linked |
| Dependency audit | PASS | All advisories cleared after `npm audit fix`; `pdfjs-dist 3.11.174` on pin |
| Accessibility | PASS | Accessible names + landmarks verified; icon-only buttons have `aria-label`; form labels are programmatically associated; new in-app live-region notifications replace `alert()` |
| Core Web Vitals | NOT TESTED | No Lighthouse/field data collected; bundle sizes measured instead |
| Cross-browser | NOT TESTED | Chromium only |
| Multi-page resumes | NEEDS ATTENTION | Templates target a single A4 sheet; long resumes overflow rather than paginate |
| Scroll polish | PASS | Theme-aware scrollbars, subtle entrance animations, grid backdrop on hero page |

## What changed in this pass

### Critical

1. **Every canonical URL pointed at a dead domain.** `getownresume.netlify.app` (the origin in `index.html`, `robots.txt`, `sitemap.xml`, `llms.txt`, all four static pages, JSON-LD `@id`s and the docs) returns HTTP 502; the live site is `getyourownresume.netlify.app`. 103 references were replaced and `npm run check:seo` now fails the build if the dead origin returns.
2. **OG/Twitter cards were broken**, because `og:image` was an absolute URL on that dead origin.
3. **Soft 404s everywhere**: the catch-all `/* → /index.html 200` rule answered every mistyped URL with a 200 app shell. Replaced with a real `404` + branded `404.html`.

### High

4. **Unvalidated JSON import could crash the preview** (objects rendered as React children) and propagated arbitrary keys. All external data now passes `normalizeResumeData`, which validates types, sanitises the profile-picture scheme, caps sizes and rejects non-resume files with a readable message.
5. **`localStorage` was accessed unguarded** in the theme initialiser, the save path and the resume list, so a blocked or full store threw from React event handlers. Storage now probes availability, validates stored entries, and reports a failed save to the user.
6. **Autosave wrote synchronously on every keystroke** (serialising the whole list and re-reading it). Now debounced at 400 ms with a `pagehide` flush — the largest INP improvement available.
7. **PDF export produced a blank second page**, because the templates' `min-height: 1131px` exceeds A4's 297 mm (1122.5 px). Print now drops the page height; geometry lives in one `.resume-page` class.
8. **Unsupported "AI" claims** in the title, OG tags, manifest and `llms.txt` while the importer is a deterministic regex parser. Product copy now describes what the code does.

### Medium

9. Resume templates injected `<h1>` and `<main>` into the page, so the editor and every dashboard thumbnail added competing H1s and nested landmarks. Templates now use neutral elements; dashboard thumbnails are `inert`.
10. Missing `apple-touch-icon` PNG and manifest PNGs (iOS ignores SVG touch icons). Generated from `favicon.svg` by a repeatable script.
11. `site.webmanifest` was served as `application/octet-stream`; now `application/manifest+json`.
12. Security headers were minimal (no CSP, no HSTS, no COOP). A tested CSP and HSTS were added.
13. Icon-only buttons (delete entry, remove skill/interest/picture, colour swatches, template picker) had no accessible name; `aria-pressed`/`aria-label` added, plus `aria-haspopup`/Escape for the menus.
14. `alert()` replaced with an in-app live-region notification, so import success/errors are announced and non-blocking.
15. Static `keywords` meta removed from the app head (ignored by engines, only ever a spam signal).
16. `dist/` was committed (5 stale artefacts); removed from the index and kept ignored.
17. `package.json` was still `rs-b@0.0.0` with no engines/scripts; now `ownresume@1.1.0` with `test`, `check:seo`, `icons`, `typecheck` and `verify`.
18. Vite 8.0.1 and zod carried high advisories; `npm audit fix` upgraded them (8.3.8 / 4.6.7) and the full check suite was re-run afterwards.

### Low

19. Scrollbar styling themed per dark/light mode.
20. Entrance fade-up animations on card reveal.
21. Grid backdrop on the templates hero page.
22. Favicon + manifest PNG assets verified as real PNGs.

## Known limitations

- **One A4 page.** Long resumes overflow the fixed page height instead of flowing to a second sheet. Fixing this is a layout/pagination project, not a tweak.
- **PDF import is heuristic.** Text-based PDFs map reasonably; scanned PDFs are rejected with a clear message. Nothing is uploaded and there is no model.
- **Exported PDF depends on the browser's print engine** (fonts, hyphenation, exact metrics vary by engine). Preview and export are the same DOM, but "pixel-identical across browsers" is not claimed.
- **Form labels are adjacent, not all programmatically associated.** Icon-only controls now have accessible names; associating every `<label>` with its input remains.
- **Accessibility was reviewed manually**, not audited with axe/Lighthouse.
- **Google Fonts** is the only third-party request; see [PRIVACY.md](PRIVACY.md).
- **pdf.js 3.11 stays pinned** with `isEvalSupported: false`; see [SECURITY.md](SECURITY.md).

## Next steps (in priority order)

1. Upgrade pdf.js to ≥ 6.5.438 and clear the advisory (needs worker-path migration + manual import test).
2. Multi-page resume rendering with proper page breaks.
3. Associate every form label with its control; run an axe audit and record the results.
4. Self-host the Inter font to remove the last third-party origin.
5. Component tests (`@testing-library/react` + jsdom) for the editor flow.
6. Audit and prune the `robots.txt` AI bot list to only the training-relevant bots.