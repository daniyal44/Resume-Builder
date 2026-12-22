# Privacy

OwnResume is a browser-local resume builder. There is no account, no server-side storage and no place for a resume to
be uploaded to, because no backend exists.

## What data exists, and where

| Data | Stored in | Leaves the device? |
| --- | --- | --- |
| Resume content (name, contact details, experience, education, skills, summary, photo) | `localStorage` key `resume_builder_resumes` in your browser | No |
| Theme preference (`light`/`dark`) | `localStorage` key `theme` | No |
| An exported JSON backup | A file you download | Only if you send it somewhere |
| An exported PDF | A file created by your browser's print dialog | Only if you send it somewhere |
| An imported PDF | Read in memory by pdf.js, then discarded | No — parsing runs locally |

There is no analytics, no cookie, no session identifier, no error reporting endpoint and no feature flag service. The app
makes no requests to its own origin after the initial page load, other than loading its own static assets.

## Third-party requests

The only third-party requests are the Inter web font:

- `https://fonts.googleapis.com/css2?family=Inter:...`
- `https://fonts.gstatic.com/s/inter/...woff2`

Like any font request, this discloses your IP address and browser user agent to Google. It carries **no resume data**.
If you need a fully first-party page, self-host the Inter woff2 files and remove those `<link>` tags from `index.html`,
`public/404.html` and the pages in `public/guides/` and `public/templates/` — that is the only change required.

The footer links to GitHub and to three guides; those are navigation links, not embedded resources.

## What the app deliberately never does

- Never posts resume data anywhere (`connect-src 'self'` in the CSP enforces this).
- Never renders imported HTML. JSON backups are parsed and validated field-by-field; unexpected keys are dropped and
  the profile picture is restricted to `data:image/*;base64` or `http(s)` URLs, so a crafted backup cannot inject a
  `javascript:` URL into the preview.
- Never loads remote images into the resume except a profile picture URL you paste yourself.

## Retention and deletion

Your data stays until you delete it:

- **Delete a resume**: the dashboard menu on a resume card → *Delete*.
- **Delete everything**: clear site data for the site in your browser (or use a private window).
- **Keep a copy**: *Download → Export JSON* writes the complete resume to a file you control.

Nothing is retained on a server, so there is no data-export or deletion request to make.

## Reporting a privacy problem

If you find a path where resume content could leave the device, treat it as a security issue and report it privately
per [SECURITY.md](SECURITY.md).
