# Architecture

OwnResume is a **static, client-only** application. There is no server, no database and no account system: the whole
product is a bundled React app plus a handful of pre-rendered HTML pages.

```
Browser
├── index.html            SEO head (meta, OG, JSON-LD) + empty #root
├── /assets/index.js      React app (single bundle)
│     ├── HomePage        dashboard, resume list, marketing sections
│     └── Editor          forms + live A4 preview (template dispatcher)
├── /assets/pdf.js        pdfjs-dist, loaded only when a PDF is imported
├── /templates/           static HTML (no JS) — crawlable landing page
├── /guides/…             static HTML (no JS) — three content pages
└── localStorage          resume_builder_resumes, theme
```

## 1. Rendering model

There is **no router**. `App` holds a single `screen` state (`home | editor`); the URL never changes, which is why the
only route is `/`. The static content pages therefore have to be real HTML files rather than SPA routes — they are the
only thing search engines can index without executing JavaScript.

Consequences that are deliberate:

- Unknown paths return a real `404` (see `public/_redirects`), not a 200 app shell. There are no deep links to break
  because every non-root URL is a static page.
- The SEO `h1` lives on the landing page and the static pages. Resume templates render the candidate's name in a
  neutral `<div>` so a page with thumbnails never contains several `h1` elements.

## 2. State and data flow

```
ResumeData (src/types/resume.ts)
   ├── header        name, headline, email, phone, site, address, picture
   ├── profiles[]    network / username / url
   ├── experience[]  company, role, dates, description
   ├── projects[]    name, description, url, dates
   ├── education[]   degree, school, year, gpa
   ├── skills[]      strings
   ├── interests[]   strings
   ├── summary / certifications / languages   free text
   └── templateId / accentColor              presentation
```

`App` owns the active resume. Each form section receives its slice plus an `onChange` callback and returns a new object;
nothing is mutated. Every path that creates a `ResumeData` from outside the app (JSON backup, PDF import, stored list)
goes through `src/services/resumeIO.ts`:

- `createBlankResume()` — one source of truth for defaults; returns fresh arrays so blank resumes are never shared.
- `normalizeResumeData(input)` — validates the shape, coerces scalar fields to strings, drops unknown keys, sanitises
  `profilePicture` to `data:image/*;base64` or `http(s)` only, validates `templateId` against the eight known ids,
  validates `accentColor` as a hex colour, dedupes skills/interests, and caps arrays (200 entries) and strings
  (20 000 chars) so a hand-edited file cannot freeze the UI.
- `parseResumeJson(text)` — JSON parse + normalize, with human-readable errors.
- `downloadJson(data)` — data-URI download with a filename derived from the resume name.

Because the templates render whatever they are handed, validation is a correctness requirement, not a nicety: an
object where a string is expected used to be able to crash the preview.

## 3. Persistence

`src/services/storage.ts` wraps `localStorage`:

| Key | Contents |
| --- | --- |
| `resume_builder_resumes` | `SavedResume[]` — `{ id, name, updatedAt, data }` |
| `theme` | `'light' \| 'dark'` |

- Every read/write is wrapped, and availability is probed once per call, so a blocked or full store degrades to an
  in-memory session plus a visible warning instead of throwing from an event handler.
- Stored entries are shape-checked on read; malformed entries from an older version are dropped rather than crashing
  the dashboard.
- `saveResume` returns `false` when the browser refuses the write; `App` surfaces that as a notification telling the
  user to export a JSON backup.

Autosave is debounced (400 ms) in a `useEffect` keyed on the resume data, so typing does not serialise the whole list on
every keystroke. A `pagehide`/`visibilitychange` flush covers the debounce window when the tab closes.

## 4. Templates and the A4 page

Every template is authored on an **800 × 1131 px** canvas (A4 at ~96 dpi) and carries the `resume-page` class, which
owns that geometry (`src/index.css`). The editor preview and the dashboard thumbnails scale the page down with CSS
transforms; the dashboard measures its own column with `ResizeObserver` so the thumbnail is correct at any width.

`ResumePreview` is a dispatcher that maps `templateId` to a template component and forwards a ref, which is what the
print pipeline clones.

## 5. PDF export

`react-to-print` clones the template node into a hidden iframe, copies the page stylesheets into it and calls
`window.print()`. The document title becomes `<Name>_Resume`, so "Save as PDF" produces a sensible filename.

`@page { size: A4; margin: 0 }` removes browser headers/footers. In print, `.resume-page` drops its `min-height`
because 1131 px is slightly taller than 297 mm (1122.5 px), which otherwise produced a blank second page.

The exported PDF is therefore produced by the browser's print engine, not by a PDF library: text stays selectable and
searchable, and typography depends on the browser's rendering of the bundled font stack.

## 6. PDF import

`src/services/pdfParser.ts` uses `pdfjs-dist` (dynamic import, worker-based) to extract text items per page, groups
items into lines by vertical position, then applies deterministic heuristics:

1. Contact details by regex (email, phone, URL, street address).
2. Name from the first lines, rejecting lines that look like sections or contact data.
3. Section detection by heading keywords (summary, experience, education, skills, projects, certifications, languages).
4. Entry splitting inside a section by blank lines and all-caps lines.

The output is a `ResumeData` object, which `App` stores as a **new** resume so an import never overwrites existing work.
There is no machine-learning model and no upload — calling this "AI" would be inaccurate, so the product copy does not.

## 7. Static pages

`public/templates/` and `public/guides/*/` are hand-written HTML with their own `static-pages.css`, meta tags, canonical
URLs and JSON-LD. Vite copies `public/` verbatim into `dist/`; the dev and preview servers use a small middleware in
`vite.config.ts` so `/templates/` resolves to `/templates/index.html` locally, matching Netlify's behaviour.

## 8. Build-time guards

- `scripts/validate-seo.mjs` (`npm run check:seo`) is the source of truth for the SEO surface: canonical origin, dead
  origin regression, sitemap ↔ `dist` mapping, unique titles, descriptions, canonical paths, JSON-LD parseability,
  `robots.txt`, `llms.txt`, manifest icons and real PNG bytes.
- `scripts/generate-icons.mjs` regenerates the PNG icons from `favicon.svg` using the Playwright Chromium that is
  already a dev dependency.
