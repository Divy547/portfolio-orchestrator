# Build troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| Scrubbing does nothing on a host but works locally | Host lacks Range support | Already handled by the Blob loader; check the fetch is not bypassed |
| Choppy at the hero's top and bottom, worse in Chrome | Ungated seeks or per-frame DOM writes added by a change | Restore the gated seek and delta-gated writes from the template |
| Still choppy with gating | Keyframe interval too long | Re-encode through `media.mjs scrub` (always `-g 8`) |
| Scrubbing freezes permanently | Seek flag deadlocked | The `error` handler must reset `seekBusy` and `pending` |
| Phones download the video or poster | Poster moved out of the stage, or eager loading added | Keep the stage poster lazy and the static image behind `<source media>` |
| Static hero on desktop, or video loading on phones | Gate strings drifted between CSS and TS | Make them identical; QA's static check names the mismatch |
| Blank hero after rotating or resizing | Gate decided once | Keep the `change` listeners on all five queries |
| Hydration mismatch warning on band text | Non-deterministic splitting | `SplitLine` must stay pure and seeded by the text |
| Effects run twice in development | React StrictMode | Expected; every effect cleans up (AbortController) so the second run is clean |
| `next build` fails: "Page ... is missing generateStaticParams" | A dynamic route without static params in export mode | Every dynamic route exports `generateStaticParams` and `dynamicParams = false` |
| `next build` fails with "An error occurred in next/font ... Cannot read properties of null (reading '1')" | `next/font/google` could not fetch the font CSS (offline, or a transient network failure; seen intermittently, never twice in a row) | Retry the build once. If it keeps failing, switch to `next/font/local` with the woff2 files in `src/fonts/` so builds need no network |
| Sitemap or OG URLs say localhost | `NEXT_PUBLIC_SITE_URL` not set for the production build | Set it in `.env.production.local` and rebuild; the handoff covers this |
| Case-study route 404s on the host | Host does not map `/work/x/` to `index.html` | `trailingSlash: true` is set; ensure the host serves `index.html` for directories |
| An entrance never plays | A later rule won the cascade | Prefix start and end states with the container class and prove each entrance plays |
| Staggered hovers lag after the entrance | Delay cleanup has lower specificity than the nth-child delays | Match or beat the specificity, then hover the later siblings to prove it |
| A scroll-driven style stops responding after its entrance | `animation-fill-mode: forwards` wins forever | Entrance on the parent, dynamic style on a child |
| Letter tails cut | Masked text without breathing room | Em-based padding with matching negative margin |
| Page drags sideways | `overflow-x: hidden` alone, or a decoration past the edge | `clip` on html and body; find the element with QA's sideways check |
| Mojibake after a scripted find-and-replace | A shell read UTF-8 with the wrong encoding | Edit files with the editor tool or explicit UTF-8 only |
| Screenshots show a blank stage where the video should be | Promoted compositor layers do not composite into some screenshots | Verify through the DOM (`--k`, opacities, `currentTime`) or a headed browser |
| The hero shows only the poster and never becomes the live scene | The scene chunk mounts on the first scroll or pointer event, or after 6 seconds; WebGL missing or Save-Data is on; or `data-force-static` was set | Scroll once; check `data-force-static` on `.hero`; check the console for a WebGL error; in QA `window.__HERO_QA__` disables the slow-device fallback |
| The static hero appears on a desktop that has a GPU | The performance guard fell through the tiers, or the GL context was lost | Check the console; lower the tier numbers in `hero/path.ts`; simplify shaders; confirm the GPU is not blocklisted (`chrome://gpu`) |
| Captions lag or jump while the scene renders | Heavy frames starve the caption loop | Lower the tier numbers; confirm the lerp loop (`ProceduralHero`) runs independently of the render; reduce `dpr` |
| `capture-hero` times out waiting for `__HERO_READY__` | The scene threw during setup (shader compile error) or the page failed to load | Open the route in `next dev`, read the console; a GLSL error prints the failing line. The script always closes its browser and cleans up |
| `capture-hero` leaves `src/app/hero-capture` or `out/` behind | A hard kill skipped the cleanup | Delete `src/app/hero-capture`, `out/` and `.next/` before building; QA fails if the route ships |
| Hydration warning about `<html>` class | The inline script adds `js` before React hydrates | Expected; `suppressHydrationWarning` on `<html>` in `layout.tsx` |
| Initial JS jumped by ~200 kB | three.js was imported statically somewhere | Only `ProceduralHero` may import the scene, through `next/dynamic`; QA's budget check shows initial vs lazy JS |
| Mobile Lighthouse LCP about 2.5 s with text as the LCP element | Preloaded font files compete with the render-blocking CSS in the simulated slow network | `preload: false` on the display and body faces in `layout.tsx` (CLS stays 0 with next/font's fallback adjustment) |
| axe: color-contrast on code comments | The Shiki comment colour is under 4.5:1 on the panel | The override at the end of `globals.css` lifts it to `#8794A2` |
| Case-study page crashes at build on a project without a hardest bug | The template assumed `metal.hardestBug` always exists | It is optional in the contract and in the template; omit it rather than invent one |
| Architecture diagram labels overlap | Several edges converge on one node | The component staggers labels per layer pair and draws them last with a halo; keep node labels short (one or two words) and at most 3 nodes per layer |
| A `.js`-scoped rule never applies | `.js` is on `<html>`, so it must be `html.js[data-motion=...] x`, not `html[data-motion] .js x` | Fix the selector |
| `look-preview` fails to build | `content/` or `data/github.snapshot.json` is missing or invalid | Run `snapshot-github.mjs` and validate the creative contracts first |
| axe: `listitem` serious on the proof log | `role="log"` on an `<ol>` removes list semantics | The log is a `div role="log"` wrapping the `<ol>` (the template does this) |
| Dozens of `C:\\Users\\...\\lighthouse.XXXX` folders appear in the project root | Under WSL, Lighthouse's Chrome launcher creates its profile folder in the working directory | `lighthouse.mjs` now runs from a temp working directory; delete old ones with `find . -maxdepth 1 -name 'C:*' -type d -exec rm -rf {} +` |
