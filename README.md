# Multi Techs Solutions public website

Production: https://www.multitechssolutions.com/

## Build

The Vercel project builds the site from the current static generator, `mts-v9-build.mjs`. The output directory is `redesign-dist`. Earlier generators and visual assets remain in Git history/the repository for rollback, but are not included in the current generated website.

```sh
npm install
node mts-v9-build.mjs
python -m http.server 8000 --directory redesign-dist
```

The local static server is for visual review only. The first-party enquiry API requires the Vercel runtime and configured private Blob storage.

## Current website

39 page templates (37 indexable), including nine detailed service pages, six industry pages, six solution scenarios, company and partnership pages, contact, insights, legal pages, sitemap, canonical metadata and legacy redirects.

- Current layout and styling: `mts-v9-enterprise-final.css`
- Menu, banner, motion and enquiry interactions: `mts-v9-experience.js`
- The content modules imported by `mts-v9-build.mjs` are the source of the service, industry and scenario descriptions. Never represent a proposed scenario as a completed client engagement without approved evidence.
- Photography credits: `mts-v9-photo-credits.txt`. The photos are licensed editorial context, not representations of company premises, staff or clients.

## Enquiries

POST `/api/enquiry/` accepts validated contact and partnership submissions. The Vercel project stores accepted enquiries in its existing private Blob store. Do not make the store public. Email delivery requires optional SMTP configuration; do not place environment credentials in source control. Company contact: info@multitechssolutions.com, +92 314 6397153.

## Quality checks

`VERCEL_ENV=preview node mts-v9-build.mjs` includes a preview-only responsive QA page at `/preview-qa.html`. It tests all current pages at 320, 390, 768 and 1440 CSS pixels, including layout overflow, headings, font, image, logo, section links, and native form validity. This test page is not generated for production.
