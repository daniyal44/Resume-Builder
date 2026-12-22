# Security policy

## Reporting a vulnerability

Please **do not** open a public issue for a security problem.

Report it privately through GitHub:
**https://github.com/daniyal44/Resume-Builder/security/advisories/new**

Include the affected page or feature, the steps to reproduce, and the impact you
expect. You will get an acknowledgement within a few days, and credit in the fix
if you want it.

## Threat model

OwnResume is a static, client-side app. There is no backend, no account system,
no database and no server-side code, so most classic attack classes (auth bypass,
IDOR, SQL injection, server-side request forgery) do not exist here.

The realistic attack surface is:

| Surface | Risk |
| --- | --- |
| Imported JSON backup | Malicious file could inject markup or unexpected types into the preview |
| Imported PDF | Malicious file could exploit the parser library |
| A pasted profile-picture URL | Could attempt a `javascript:` URL or a tracking pixel |
| Supply chain | A dependency could ship an exploit to every visitor |
| Hosting headers | A site framed by a hostile page, or an XSS that survives CSP |

In scope:

- Cross-site scripting through imported JSON or PDF content
- Leaking stored resume data to a third party
- Dependency vulnerabilities reachable from the built app
- Weaknesses in the CSP or response headers we control

Out of scope:

- Findings that require a compromised browser, extension or device
- Missing headers on third-party preview hosts (report those to the host)
- Rate limiting or brute force — there are no accounts or login endpoints
- Physical access to a device with the browser profile unlocked

## Controls implemented

| Control | Where |
| --- | --- |
| Imported JSON is parsed and validated field-by-field; unknown keys dropped, arrays and string lengths capped | `src/services/resumeIO.ts` |
| Profile picture restricted to `data:image/*;base64` or `http(s)` URLs | `resumeIO.ts#sanitizeImageSource` |
| No `dangerouslySetInnerHTML` anywhere; all resume text renders as text nodes | `src/components/**` |
| Storage access guarded against blocked/quota-full browsers; malformed entries dropped on read | `src/services/storage.ts` |
| `isEvalSupported: false` passed to pdf.js (mitigates GHSA-wgrm-67xf-hhpq) | `src/services/pdfParser.ts` |
| CSP: `default-src 'self'`, `script-src 'self'`, `object-src 'none'`, `connect-src 'self'`, `frame-ancestors 'self'`, `upgrade-insecure-requests` | `public/_headers` |
| HSTS, `nosniff`, `Referrer-Policy`, `X-Frame-Options`, COOP, restrictive `Permissions-Policy` | `public/_headers` |
| No secrets, tokens or API keys in the repository or the bundle (there is nothing to configure) | — |
| No third-party scripts; the only remote assets are Google Fonts files | `index.html`, `public/**` |

## Known advisories

`npm audit` (after `npm audit fix` upgraded Vite and zod) reports:

**1. `pdfjs-dist@3.11.174` — high, GHSA-wgrm-67xf-hhpq (CVE-2024-4367).**
"Arbitrary JavaScript execution upon opening a malicious PDF." Fixed in
`pdfjs-dist >= 6.5.438`, a three-major-version jump from 3.x.

Mitigation in place: the parser is initialised with `isEvalSupported: false`, which
disables the dynamic-function path the exploit relies on, and the deployed CSP has no
`'unsafe-eval'`, so an injected script could not execute or phone home (`connect-src 'self'`).

Residual risk: low, but the dependency is still flagged. **Upgrading pdf.js to v6 is
tracked in [ROADMAP.md](ROADMAP.md)** and requires a worker-path/API migration plus a
manual import test with real PDFs.

**2. `tar` / `@mapbox/node-pre-gyp` — critical, dev/build toolchain only.**
Reached through optional native build dependencies. It never ships in `dist/` and is not
present in the browser bundle; there is no runtime exposure. Cleared by the parent
packages' next releases.

**3. `@typescript-eslint/*` + `minimatch` — moderate, lint tooling only.**
Dev-only, no runtime exposure.

## Supported versions

The deployed site always runs the latest `main`. Fixes are shipped there rather
than backported to older commits.

## Verifying the deployed headers

```bash
curl -sI https://getyourownresume.netlify.app/ | grep -iE "content-security-policy|strict-transport|referrer|permissions"
```
