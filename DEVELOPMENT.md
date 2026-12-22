# Development

## Requirements

| Tool | Version |
| --- | --- |
| Node.js | **20.19+ or 22.12+** (Vite 8 and Vitest 4 constraints); CI uses 20 and 22 |
| npm | 10+ (lockfile is npm v3 format) |

No backend, database or API key is required. Everything runs in the browser.

## First run

```bash
npm ci            # reproducible install from package-lock.json
npm run dev       # http://localhost:5173
```

The dev server binds to `localhost` (IPv6 `::1` on Windows). If a tool cannot reach `http://localhost:5173`, use
`http://[::1]:5173` rather than rewriting the config.

## Daily loop

```bash
npm run lint       # ESLint (flat config)
npm run typecheck  # tsc -b, no emit
npm test           # Vitest unit suite
npm run build      # typecheck + production bundle into dist/
npm run check:seo  # validates dist/ — run after a build
```

`npm run verify` runs all of the above in order and is the command CI effectively performs.

## Conventions

- **TypeScript strict** with `noUnusedLocals` and `noUnusedParameters`; `verbatimModuleSyntax` means type-only imports
  must use `import type`.
- Components are function components. Templates use `forwardRef` because the print pipeline clones their DOM node.
- Tailwind utilities only — no new global CSS except for geometry that must be shared (the `.resume-page` A4 box and the
  print rules in `src/index.css`).
- Every interactive element needs an accessible name and a visible focus ring (the global `:focus-visible` rule must not
  be removed).
- No `localStorage` access outside `src/services/storage.ts`; no raw `JSON.parse` of user files outside
  `src/services/resumeIO.ts`.
- No analytics, no third-party scripts, no network calls with resume content. That is a product constraint.

## Adding a template

1. Create `src/components/templates/YourTemplate.tsx`:
   - `forwardRef<HTMLDivElement, { data: ResumeData }>`,
   - root element: `className="bg-white resume-page …"` (the class supplies the 800 × 1131 A4 box),
   - read `data.accentColor` with a fallback,
   - use the candidate's name in a `<div>`, not an `<h1>` — templates are embedded in pages that already have an `h1`.
2. Register the id in `src/components/ResumePreview.tsx` **and** in `TEMPLATE_IDS` in `src/services/resumeIO.ts`
   (validation rejects unknown ids) **and** in the template list in `src/components/forms/DesignForm.tsx`.
3. Document it in `README.md` and `public/templates/index.html`.

## Editing the static SEO pages

They are plain HTML with no JavaScript because crawlers and answer engines read them without executing the app.
When you edit one:

- keep `<title>`, meta description, canonical and OG tags in sync with the live origin;
- keep heading levels ordered and exactly one `h1`;
- run `npm run build && npm run check:seo` — it fails on a wrong canonical, a duplicate title, invalid JSON-LD or a
  sitemap entry with no matching file.

## Regenerating icons

```bash
npx playwright install chromium   # once, if the browser is missing
npm run icons
```

This renders `public/favicon.svg` at 180, 192 and 512 px into `public/apple-touch-icon.png` and `public/icons/`.
iOS does not support SVG touch icons, which is why the PNGs exist.

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `curl http://127.0.0.1:5173` fails but the server says "ready" | Vite binds to IPv6 localhost; use `http://localhost:5173` |
| `dist/index.html` still shows an old canonical | `dist/` is build output; rebuild. It is no longer tracked in git |
| PDF export opens a print dialog with a URL in the header | Use a browser that honours `@page { margin: 0 }`; Chrome/Edge are the reference |
| Vitest cannot find tests | Tests live in `tests/**/*.test.ts`; run `npm test` from the repo root |
| `check:seo` complains `dist/ not found` | Run `npm run build` first — the validator inspects the built output |
