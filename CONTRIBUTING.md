# Contributing to OwnResume

Thanks for helping out. OwnResume is a free, private, account-free resume builder, and
contributions of every size are welcome — a typo fix, a new template, or an accessibility
improvement.

## Getting started

```bash
npm ci              # reproducible install from the lockfile
npm run dev         # http://localhost:5173
npm run lint        # ESLint
npm test            # Vitest unit suite
npm run build       # type-check + production bundle
npm run check:seo   # validates the built dist/ (run after build)
npm run verify      # all of the above, in order
```

Node 20.19 or newer (Vite 8 and Vitest 4 require it). There is no backend: everything runs in the
browser and resume data is stored in `localStorage`.

## Project layout

| Path | What lives there |
| --- | --- |
| `src/components/forms/` | Section-by-section editor fields |
| `src/components/templates/` | The eight A4 resume layouts |
| `src/components/HomePage.tsx` | Dashboard: hero, continue card, document grid |
| `src/components/MarketingSections.tsx` | On-page features / how-it-works / FAQ copy |
| `src/services/` | `resumeIO` (model + validation), `storage` (guarded `localStorage`), `pdfParser` |
| `tests/` | Vitest suites for the resume model, storage and PDF parser |
| `scripts/` | Build-time SEO validator and the icon generator |
| `public/` | Static SEO/AEO pages, `robots.txt`, `sitemap.xml`, `llms.txt`, OG image |
| `index.html` | Meta tags and JSON-LD structured data |

## Adding a template

1. Create `src/components/templates/YourTemplate.tsx` — `forwardRef<HTMLDivElement>`, accepts
   `data: ResumeData`, renders a white page that prints to exactly one A4 sheet. Put the `resume-page`
   class on the root element: it owns the 800 × 1131 px geometry.
2. Read the accent colour from `data.accentColor` and fall back to a sensible default.
3. Do **not** use `<h1>` or `<main>` inside a template. Templates are embedded in pages that already have one
   of each, and in up to five dashboard thumbnails at once. Use neutral elements (`div`/`p`/`h2`/`h3`).
4. Register the id in `ResumePreview.tsx`, in `TEMPLATE_IDS` (`src/services/resumeIO.ts`) and in the list in
   `src/components/forms/DesignForm.tsx`.
5. Add a row for it to `README.md` and to `public/templates/index.html`, then run
   `npm run build && npm run check:seo`.

## UI rules

- Everything must work from 320 px up. Test both light and dark themes.
- Use Tailwind utilities already in the file; avoid new global CSS.
- Interactive elements need an accessible name (`aria-label` or visible text) and a visible
  focus state. Do not remove `:focus-visible` outlines.
- Keep one `<h1>` per page and order headings without skipping levels.
- Icon-only buttons must carry an `aria-label` that names the item they affect.
- Never render user input with `dangerouslySetInnerHTML`, and never call `localStorage` outside
  `src/services/storage.ts`. Imported data must go through `normalizeResumeData`.

## Content and SEO pages

The landing pages in `public/templates/` and `public/guides/` are plain HTML with no
JavaScript, because that is what crawlers and answer engines read. If you edit them, keep
the `<title>`, meta description, canonical URL, Open Graph tags and JSON-LD in sync.

## Commits and pull requests

- Commit messages follow `type: summary` — `feat:`, `fix:`, `docs:`, `refactor:`, `chore:`.
- One logical change per pull request; describe *why* in the body.
- `npm run lint`, `npm test`, `npm run build` and `npm run check:seo` must pass — CI runs all four on
  Node 20 and 22.
- Add or extend a test in `tests/` when you change the resume model, storage or the PDF parser.
- Never commit personal resume data, tokens, `.env` files, exported PDFs or build output (`dist/`).

## Security

Please report vulnerabilities privately — see [SECURITY.md](SECURITY.md).
