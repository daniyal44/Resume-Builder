# Roadmap

Status: **1.1.0 shipped** (12 November 2026). This file lists work that is *not* done yet, in priority order.
Completed work is recorded in [CHANGELOG.md](CHANGELOG.md) and [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Now — correctness and security

| Item | Why | Notes |
| --- | --- | --- |
| Upgrade `pdfjs-dist` to ≥ 6.5.438 | Clears GHSA-wgrm-67xf-hhpq (CVE-2024-4367); currently mitigated with `isEvalSupported: false` | Worker path and module names change; needs a manual import test with real resumes and a browser-support review |
| Associate every `<label>` with its control | Screen readers currently get some field names from placeholders | Mechanical: add `id`/`htmlFor` across `src/components/forms/` |
| Multi-page resumes | A resume longer than one A4 sheet overflows instead of paginating | Needs page-break rules per template and a preview that shows multiple sheets |
| Self-host the Inter font | Removes the last third-party request (Google Fonts sees visitor IPs) | Add woff2 files + `@font-face`, drop the `<link>` tags in `index.html` and the static pages |

## Next — quality gates

| Item | Why |
| --- | --- |
| Component tests with `@testing-library/react` + jsdom | Cover the editor flow (add entry → preview updates → autosave) |
| Recorded accessibility audit (axe + Lighthouse) | Current a11y work is manually reviewed only |
| Cross-browser pass (Firefox, Safari) | Chromium is the only engine exercised, and print output is engine-specific |
| PDF import fixture set | The parser is tested at text level, not against real-world PDFs |

## Later — product

| Item | Notes |
| --- | --- |
| Word/DOCX export | Deliberately not attempted: it needs a document generator and a new dependency |
| Cover letter builder | Reuses the resume model and templates |
| ATS keyword score | Must stay local and heuristic — no uploading of resumes to any service |
| More locales | Requires translating the static pages as well as the UI |

## Explicitly out of scope

- Accounts, cloud sync, team sharing or any backend — the privacy model is the product.
- Analytics or third-party tracking.
- Server-side PDF rendering.

## Historical note

The previous version of this file listed 2024 milestones (cloud storage, LinkedIn import, "AI" suggestions)
alongside features that had already shipped. Those items are intentionally dropped or deferred: cloud storage and
LinkedIn import contradict the local-only privacy model, and automated "AI" suggestions were never implemented —
the importer is a deterministic parser.
