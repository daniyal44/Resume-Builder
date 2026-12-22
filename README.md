# OwnResume — Free Resume Builder

A fast, private, fully responsive resume builder built with **React 19 + TypeScript + Vite + Tailwind CSS v4**.

Create an ATS-friendly resume in minutes, preview the exact A4 page live, import an existing PDF, and export a print-ready PDF — without an account, a paywall or an upload.

> **Live:** https://getyourownresume.netlify.app/

[![Live site](https://img.shields.io/badge/live-getyourownresume.netlify.app-3b82f6?style=flat-square&logo=netlify&logoColor=white)](https://getyourownresume.netlify.app/)
[![CI](https://img.shields.io/github/actions/workflow/status/daniyal44/Resume-Builder/ci.yml?branch=main&style=flat-square&label=lint%20%26%20build)](https://github.com/daniyal44/Resume-Builder/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-22c55e?style=flat-square)](LICENSE)
[![React 19](https://img.shields.io/badge/React-19-087ea4?style=flat-square&logo=react&logoColor=white)](package.json)
[![Vite 8](https://img.shields.io/badge/Vite-8-646cff?style=flat-square&logo=vite&logoColor=white)](package.json)
[![Tailwind CSS v4](https://img.shields.io/badge/Tailwind-v4-06b6d4?style=flat-square&logo=tailwindcss&logoColor=white)](package.json)

## ✨ Features

| Feature | Description |
| --- | --- |
| **8 templates** | Classic · Modern Sidebar · Bold Header · Professional Split · Minimal · Elegant Minimal · Creative Grid · Pikachu |
| **Live A4 preview** | Edit, preview or split view; the preview scales to the width of its panel at any screen size |
| **PDF import** | Text-based PDFs are parsed (deterministic rules, no upload) and mapped into the form fields |
| **JSON backup** | Export and restore the complete resume model; imported files are validated before they render |
| **PDF export** | Real A4 sheet, no browser headers/footers, no watermark |
| **Autosave** | Debounced writes to `localStorage`, flushed when the tab is hidden or closed |
| **Light & dark** | Theme-aware UI with system-aware default and a remembered preference |
| **Responsive** | One layout from 320 px phones to ultrawide desktops |
| **SEO / AEO / GEO** | Structured data, sitemap, crawler policy, `llms.txt`, on-page FAQ, four static JS-free landing pages |

## 🧱 Tech stack

- **React 19** + **TypeScript 5.9**
- **Vite 8** build tooling (Rolldown)
- **Tailwind CSS v4** (`@tailwindcss/vite`) with a `dark` custom variant
- **pdfjs-dist** for PDF text extraction (lazy-loaded, in a worker)
- **react-to-print** for PDF output through the browser print pipeline
- **lucide-react** icons
- **Vitest** for unit tests
- **Playwright** (dev-only) for generating the PNG app icons

## 🚀 Getting started

```bash
# 1. Install (lockfile is committed — use npm ci for reproducible builds)
npm ci

# 2. Start the dev server
npm run dev          # http://localhost:5173

# 3. Production build (type-check + bundle into dist/)
npm run build

# 4. Preview the production build
npm run preview
```

Node 20.19+ is required (Vite 8 constraint); CI runs Node 20 and 22.

## 🛠️ Scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Vite dev server with the pretty-URL middleware for the static pages |
| `npm run build` | `tsc -b` then `vite build` into `dist/` |
| `npm run preview` | Serves `dist/` locally |
| `npm run lint` | ESLint (flat config, TypeScript + React hooks rules) |
| `npm run typecheck` | `tsc -b` only |
| `npm test` | Vitest unit suite (`tests/`) |
| `npm run check:seo` | Validates the built SEO surface — **run after `npm run build`** |
| `npm run icons` | Regenerates `apple-touch-icon.png` and the manifest PNGs from `favicon.svg` |
| `npm run verify` | lint → build → SEO validation → tests |

## 📁 Project structure

```
public/
  favicon.svg          # brand mark
  apple-touch-icon.png # 180×180 iOS icon (generated from favicon.svg)
  icons/               # 192/512 PNG manifest icons (generated)
  og-image.png         # 1200x630 social / AI answer card
  robots.txt           # crawler policy + explicit AI-bot allow list
  sitemap.xml          # all crawlable URLs
  llms.txt             # answer-engine summary (GEO)
  site.webmanifest     # installable PWA metadata
  _redirects           # Google verification passthrough + true 404s
  _headers             # CSP, security and cache headers
  404.html             # branded not-found page (served with a 404 status)
  static-pages.css     # shared stylesheet for the static SEO pages
  templates/
    crawlable "free resume templates" landing page
  guides/
    how-to-write-a-resume/   # resume writing guide
    ats-resume/              # ATS optimisation guide
    resume-format/           # format, sections and length guide

src/
  components/
    HomePage.tsx           # dashboard, hero, document grid
    MarketingSections.tsx  # features, how it works, FAQ
    ResumePreview.tsx      # template dispatcher
    forms/                 # section-by-section editor
    templates/             # 8 resume layouts
  services/
    resumeIO.ts           # resume model: defaults, validation, JSON import/export
    storage.ts            # guarded localStorage persistence (resume list + theme)
    pdfParser.ts          # PDF → ResumeData mapping
  types/resume.ts         # shared data model
tests/                    # Vitest suites for the resume model, storage and parser
index.html              # SEO/AEO/GEO head (meta, OG, JSON-LD)
```

## 🔍 SEO / AEO / GEO

Implemented in `index.html` and `public/`:

- Descriptive title, meta description, canonical, `hreflang`
- Open Graph + Twitter `summary_large_image` cards with a 1200×630 image
- JSON-LD `@graph`: `WebSite`, `Organization`, `WebApplication`, `HowTo`, `FAQPage`
- One `h1` per page (resume templates no longer inject their own `h1`/`main` landmarks)
- On-page FAQ that mirrors the `FAQPage` schema
- `robots.txt` with explicit allowances for GPTBot, OAI-SearchBot, ClaudeBot, PerplexityBot, Google-Extended…
- `llms.txt` for LLM answer engines, plus a valid `sitemap.xml`
- `npm run check:seo` fails the build if any of the above drifts (wrong origin, missing page, invalid JSON-LD, duplicate title, broken manifest icon)

**Crawlable content pages.** Because the builder is a client-rendered SPA, ranking content lives in four static HTML pages built without JavaScript: `/templates/`, `/guides/how-to-write-a-resume/`, `/guides/ats-resume/` and `/guides/resume-format/`. Each has its own title, description, canonical, OG tags and schema, and they interlink with the builder and each other.

See [SEO-AEO-GEO.md](SEO-AEO-GEO.md) for the checklist and [MASTER_PLAN.md](MASTER_PLAN.md) for the roadmap.

## 🔒 Privacy

Resume content is stored only in the visitor's browser (`localStorage`). There is no backend, no analytics, and no upload of personal data. Imported JSON is validated and sanitised before rendering. See [PRIVACY.md](PRIVACY.md).

## 📦 Deployment

Static SPA + static pages: build command `npm run build`, publish directory `dist` (see [netlify.toml](netlify.toml)). Headers and redirects live in `public/_headers` and `public/_redirects`; full instructions are in [DEPLOYMENT.md](DEPLOYMENT.md).

### Push from Windows

`github.bat` stages everything, commits, rebase-syncs with `origin/main` and pushes in one step. It refuses to run outside a git repo, and stops before pushing if the rebase conflicts.

```bat
github.bat                          :: default commit message
github.bat "fix: mobile layout"     :: your own commit message
github.bat "feat: split view" --build  :: lint + build first, then push
github.bat --help                   :: usage
```

## 📚 Documentation

| Document | Purpose |
| --- | --- |
| [ARCHITECTURE.md](ARCHITECTURE.md) | How the app, data model and print pipeline fit together |
| [DEVELOPMENT.md](DEVELOPMENT.md) | Local setup, scripts, conventions, troubleshooting |
| [TESTING.md](TESTING.md) | What the tests cover, and what is verified manually |
| [DEPLOYMENT.md](DEPLOYMENT.md) | Build, Netlify config, headers, redirects, rollback |
| [PERFORMANCE.md](PERFORMANCE.md) | Measured bundle sizes and known performance characteristics |
| [PRIVACY.md](PRIVACY.md) | What data exists, where it lives, what leaves the device |
| [SECURITY.md](SECURITY.md) | Threat model, reporting a vulnerability, CSP |
| [SEO-AEO-GEO.md](SEO-AEO-GEO.md) | Discoverability checklist and release gates |
| [MASTER_PLAN.md](MASTER_PLAN.md) | Phased roadmap and acceptance criteria |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | Current state, verified checks, known limitations |
| [CHANGELOG.md](CHANGELOG.md) | Version history |
| [ROADMAP.md](ROADMAP.md) | Planned product work |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to contribute |

## 🤝 Contributing

Contributions are welcome — new templates, form UX, accessibility and the SEO pages all help. Read [CONTRIBUTING.md](CONTRIBUTING.md) first, and report security issues privately per [SECURITY.md](SECURITY.md).

## 📄 License

[MIT](LICENSE) © 2026 Daniyal — free for personal and commercial use, including generated resumes.