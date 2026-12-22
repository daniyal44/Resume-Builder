# Deployment

OwnResume is a static site: `vite build` produces `dist/`, and any static host can serve it. The reference target is
Netlify at **https://getyourownresume.netlify.app/**.

> The canonical origin is `https://getyourownresume.netlify.app`. Every canonical URL, OG image URL, sitemap entry,
> `robots.txt` sitemap line, `llms.txt` link and JSON-LD `@id` must use that origin. `npm run check:seo` enforces this
> and also fails if the old, non-resolving origin `getownresume.netlify.app` reappears anywhere in the source.

## Build settings

From `netlify.toml`:

| Setting | Value |
| --- | --- |
| Build command | `npm run build` (`tsc -b && vite build`) |
| Publish directory | `dist` |
| Node version | `22` (`build.environment.NODE_VERSION`) |
| Production branch | `main` (`context.production.only`) |
| Deploy previews / branch deploys | same build command and publish directory |

`dist/` is **not** committed (it is in `.gitignore`; previously tracked build artefacts were removed from the index).
Every deploy builds from source, so a stale bundle cannot be shipped.

No environment variables, secrets or Netlify functions are required. There is no backend.

## Headers — `public/_headers`

| Header | Value / purpose |
| --- | --- |
| `Content-Security-Policy` | `default-src 'self'`; scripts are own-origin only; inline styles allowed (React + print pipeline); fonts from `fonts.gstatic.com`; images `self`, `data:` and `blob:` (uploaded avatars are data URLs, pdf.js workers use blob); `object-src 'none'`; `frame-ancestors 'self'`; `upgrade-insecure-requests` |
| `Strict-Transport-Security` | 1 year, `includeSubDomains` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `SAMEORIGIN` (with `frame-ancestors 'self'`) |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Permissions-Policy` | camera, microphone, geolocation, payment and USB disabled |
| `X-Robots-Tag: noindex` | `/404.html` only |

Cache policy:

| Path | `Cache-Control` |
| --- | --- |
| `/assets/*` (hashed) | `public, max-age=31536000, immutable` |
| `/index.html`, `/templates/index.html`, `/guides/*`, `/404.html` | `public, max-age=0, must-revalidate` |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/site.webmanifest` | `public, max-age=86400` / `3600` |
| images (`/og-image.png`, `/favicon.svg`, `/apple-touch-icon.png`, `/icons/*`) | `public, max-age=604800` |

`/site.webmanifest` is explicitly served as `application/manifest+json`; Netlify otherwise sends
`application/octet-stream`, which stops browsers treating it as JSON.

The CSP is applied by the host, not by the dev server. It was verified in Chromium by serving `dist/` with the same
header: no console errors, no violation reports, styles and the Inter font load, and the print pipeline works.

## Redirects — `public/_redirects`

```
/google1ab7400cf65ca469.html    /google1ab7400cf65ca469.html    200!   # Search Console token file
/*                              /404.html                       404    # real 404s
```

The app has exactly one route (`/`). Every other URL is either a real static file or a mistake, so unknown paths must
return a genuine `404` status. The previous catch-all `200` fallback returned the app shell with HTTP 200 for every
mistyped URL, which is a soft-404 for crawlers.

If a client-side router is ever introduced, replace the `404` rule with the SPA fallback and re-add per-route metadata.

## Deploying

```bash
npm ci
npm run verify      # lint → build → check:seo → tests
# push to main, or drag dist/ into Netlify for an emergency static deploy
```

Checklist after a deploy:

1. `curl -sI https://getyourownresume.netlify.app/ | grep -i content-security-policy`
2. `curl -s https://getyourownresume.netlify.app/ | grep canonical` → the live origin
3. `curl -s https://getyourownresume.netlify.app/sitemap.xml | head` → XML, live origin
4. `curl -o /dev/null -w "%{http_code}\n" https://getyourownresume.netlify.app/this-does-not-exist` → `404`
5. Open the site, export a PDF, and confirm the printed page is a single A4 sheet.
6. Search Console → request indexing for any changed URL.

## Rollback

Netlify keeps every deploy: pick the previous successful deploy in **Deploys → Publish deploy**. Because the app is
stateless, rolling back the front end is safe; user resumes live in their own browsers and are unaffected.

## Other hosts

- **GitHub Pages**: set `base: '/<repo-name>/'` in `vite.config.ts` for project pages, and re-check every canonical and
  `_headers`-dependent behaviour (Pages ignores `_headers`/`_redirects`; use `404.html` as the not-found page and rely
  on `<meta http-equiv>` only as a last resort for the CSP).
- **Cloudflare Pages / Vercel**: `_headers`/`_redirects` are Netlify-specific; port them to `_headers` (Cloudflare) or
  `vercel.json` before switching, otherwise the site ships without a CSP and with soft 404s.
