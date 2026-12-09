# Flow Trigger website

Landing page and privacy policy for the [Flow Trigger](https://chromewebstore.google.com/detail/flow-trigger/ejbgmeaphiabkapanecnhnemdhjlegfe)
Chrome extension: one-click webhook triggers from the browser toolbar.

Live site: https://pccassin.github.io/flowtrigger/

> The extension's source code is **not** in this repository.

## Structure

| File | Purpose |
| --- | --- |
| `index.html`, `privacypolicy.html`, `404.html` | Pages |
| `styles.css`, `site.js` | Shared styles and the small script (kept external so the CSP can forbid inline code) |
| `favicon.svg`, `og-image.png` | Icons / social preview |
| `robots.txt`, `sitemap.xml` | SEO |

## Develop

Static site, no build step:

```bash
python3 -m http.server 8080
```

Then open http://localhost:8080. CI (`.github/workflows/checks.yml`) validates the HTML on every PR.

## Deploy

GitHub Pages, branch `main`, folder `/`.
