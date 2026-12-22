# Testing

## Automated

```bash
npm test          # Vitest, node environment, 29 tests
npm run lint      # ESLint
npm run build     # tsc -b + vite build (type errors fail the build)
npm run check:seo # post-build SEO validator
```

CI (`.github/workflows/ci.yml`) runs all four on Node 20 and 22.

### What the unit suite covers (`tests/`)

| File | Coverage |
| --- | --- |
| `resumeIO.test.ts` (15) | Blank resume defaults and freshness; full round-trip; `{data}` and legacy `{resumeData}` wrappers; rejection of non-resume input; non-string fields coerced without leaking objects into the templates; unknown template / invalid accent fallbacks; skill dedupe preserving order; id generation vs preserved ids; `profilePicture` scheme sanitising; array caps; JSON parse errors; export filename |
| `storage.test.ts` (9) | Availability probe; save/list; update-in-place; delete; corrupted JSON; non-array payload; malformed-entry filtering; quota/write failure returns `false`; theme persistence and unknown values |
| `pdfParser.test.ts` (5) | Contact extraction (email, normalised phone, URL); section mapping (summary, experience, education, skills, languages); comma-splitting and dedupe of skills; empty document fallback; empty optional sections |

These are the parts where a silent regression would corrupt user data or crash the preview, so they are tested at the
data boundary rather than through the UI.

## Manual / browser verification

There is no component or end-to-end test suite in the repository. The following was verified by hand in Chromium
against the production build served with the real `_headers` CSP:

| Check | Result |
| --- | --- |
| Page renders with the CSP applied (styles, Inter font, SVG icons, no violations) | Pass — no console errors, no CSP violation reports |
| Create resume → editor opens with 8 templates and Split view | Pass |
| Typing a name/headline updates the live A4 preview | Pass |
| Autosave writes to `localStorage` after the debounce | Pass (`resume_builder_resumes` contained the edited resume) |
| PDF export runs the print pipeline (document title became `Jane_Doe_Resume`) | Pass — native print dialog is browser UI, not covered by the automated checks |
| Only one `h1` and one `main` landmark in the app document | Pass |
| Unknown URL returns HTTP 404 (not a 200 app shell) | Pass |
| Pretty static pages `/templates/`, `/guides/*/` resolve locally and in `dist/` | Pass |

### Not covered

- Real PDF import against a library of production resumes (the parser is covered by text-level tests only).
- Pixel comparison between preview and exported PDF — that requires the browser print engine and is inherently
  engine-specific.
- Accessibility audit with axe/Lighthouse. Focus states, accessible names and landmarks were reviewed in code and in
  the accessibility tree, but no audit has been recorded.
- Cross-browser matrix (Firefox/Safari). Chromium is the only browser exercised.
- Emailing/screen-reader testing of the printed document.

If you add React component tests, put them in `tests/` and use `@testing-library/react` with the `jsdom` environment;
keep the current data-boundary tests as the fast, dependency-free layer.
