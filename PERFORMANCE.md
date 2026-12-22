# Performance

All numbers below come from the local production build (`npm run build`, Vite 8 / Rolldown) on 12 November 2026.
No Lighthouse or Core Web Vitals field data has been collected for this project — see "Not measured" at the end.

## Measured bundle output

| Asset | Raw | Gzip | When it loads |
| --- | --- | --- | --- |
| `index.html` | 11.3 kB | 2.9 kB | Every visit |
| `assets/index-*.css` | 60.9 kB | 10.3 kB | Every visit (one stylesheet) |
| `assets/index-*.js` (app) | 350.8 kB | 91.2 kB | Every visit |
| `assets/pdf-*.js` (pdfjs-dist) | 366.2 kB | 108.0 kB | **Only on first PDF import** |
| `assets/pdf.worker.min-*.js` | 1,133.7 kB | — | **Only during PDF import, in a worker** |

Initial JS is ~91 kB gzip. PDF parsing — the largest dependency by far — never touches the initial page load, because
`extractPdfText` dynamic-imports the pdf.js legacy build and its worker.

## What was changed for performance

| Change | Why it matters |
| --- | --- |
| Debounced autosave (400 ms) with a `pagehide` flush | Previously every keystroke serialised the entire resume list and re-parsed it to refresh the dashboard — the dominant INP risk while typing |
| `ResizeObserver` preview scaling | Replaces a `setTimeout(50)` + window `resize` listener; the A4 preview now measures its own panel (and subtracts padding), so it stays correct when the sidebar collapses and never overflows its column |
| Print-time `min-height` override | Removes a blank second page from every exported PDF (1131 px > 297 mm) |
| Single shared `.resume-page` class | One A4 geometry definition instead of eight duplicated Tailwind literals |
| Static HTML content pages | Guides and the templates page are pre-rendered and need no JavaScript to be read or ranked |
| Lazy pdf.js | The import feature costs nothing until used |

## Known costs

- `pdfjs-dist@3` ships a legacy build whose worker bundle is 1.13 MB. It is worker-scoped and only fetched on import,
  but users on very slow connections will notice it. Upgrading to pdf.js v4/v5 would change the bundle layout and needs
  a compatibility pass — deliberately not attempted here.
- The Rolldown build prints a warning because the pdf.js legacy build uses `eval("require")`. It is a third-party build
  artefact and does not affect the app bundle; CSP does not block it because the code path is not executed in the
  browser build.
- Fonts are loaded from Google Fonts (`fonts.googleapis.com` + `fonts.gstatic.com`) with `display=swap`. This is the only
  third-party request; self-hosting Inter would remove two connections and one render-blocking stylesheet.

## Not measured

- Lighthouse / PageSpeed Insights scores (Performance, Accessibility, Best Practices, SEO).
- LCP, INP and CLS in the field or in a lab run.
- Time to first resume paint with a very large resume (hundreds of entries).

Any claim of a specific score would be fabricated. Run PageSpeed Insights against the deployed URL before quoting
numbers in a release note.

## Budget for future changes

| Metric | Budget |
| --- | --- |
| Initial JS (gzip) | < 120 kB |
| Initial CSS (gzip) | < 15 kB |
| Any single lazily loaded chunk | < 400 kB gzip |
| Additional third-party origins | 0 (currently 2: Google Fonts) |
