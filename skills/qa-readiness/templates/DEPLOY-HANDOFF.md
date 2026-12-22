# Deploy handoff: {{NAME}}

The site is a static export in `out/`. Hero mode: {{HERO_MODE}}. Portrait: {{PORTRAIT}}. Nothing has been deployed; these are the steps for you to do by hand.

## 1. Set the public address, then rebuild

Canonical links, Open Graph tags and the sitemap need the real URL.

1. Create `.env.production.local` in the project folder with one line: `NEXT_PUBLIC_SITE_URL=https://your-domain.example`
2. Run `npm run build`.
3. Run `node {{QA_STATIC}} --root . --release` (or ask your agent to "re-run release checks"). It must pass.

If the site will live under a sub-path (for example `https://example.com/portfolio/`), add `basePath: '/portfolio'` to `next.config.mjs` and rebuild; media paths are root-absolute otherwise.

## 2. Upload

Upload the **contents** of `out/` (not the folder itself) to any static host. `index.html` must sit at the top level of what you upload.

- **Directory indexes:** every page is `<path>/index.html` (trailing slashes on). Most static hosts serve these automatically; if yours needs a setting, enable "serve index.html for directories".
- **Caching (recommended):** files under `/_next/static/` are content-hashed and can be cached for a year (`Cache-Control: public, max-age=31536000, immutable`). Keep HTML and `/media/` on short or revalidating cache.
- **Compression:** enable gzip or Brotli for HTML, JS, CSS and SVG. Videos and images are already compressed; do not recompress them.
- **Hero:** {{HERO_NOTE}}
- **Headers worth adding:** `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`.

## 3. Check it live

1. Open the live URL in Chrome on a laptop: scroll the hero top to bottom and back, quickly and slowly.
2. Open it on your phone on mobile data: the hero should run (a procedural hero runs live at a lighter quality; a video hero shows the composed still image instead).
3. Share the link in a chat app to confirm the preview image and title.
4. Visit `/sitemap.xml` and `/robots.txt`.

## Updating later

- New portrait: drop it into `.portfolio/inbox/` and ask your agent to "add my portrait"; only the portrait and build steps rerun, no credits.
- New project or refreshed GitHub numbers: ask your agent to "refresh the GitHub snapshot" or "add project X"; then rebuild and re-upload `out/`.
