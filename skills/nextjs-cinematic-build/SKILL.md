---
name: nextjs-cinematic-build
description: Phase skill of portfolio-orchestrator. Scaffolds and wires the portfolio as a Next.js 15 App Router static export from proven templates - the WebGL scene (the ready-made STRATA hero, the ready-made flip-dot wall or a custom theme; scroll-driven, light on phones, with static and reduced-motion fallbacks), the optional video-scrub hero, core-sample strata from verified GitHub data, the real-portrait section, case-study pages with build-time diagrams and code, and the whole-site motion system. Use when the orchestrator reaches build-scaffold, github-snapshot, hero-capture or build-wire, or when the user asks to change the portfolio's code, layout, hero or interactions.
---

# Next.js Cinematic Build

You are the engineer who comes in after the creative package and designs the whole page around it. The templates are proven code: `templates/` is the base and the STRATA theme, `templates-wall/` is laid over it for the flip-dot wall. Copy them with `scripts/scaffold.mjs`, then adapt the layout. Do not rewrite the engine from memory.

**Read first:** `references/procedural-scene.md` (the default hero: how it works, how to tune it, its limits), `references/scroll-engine.md` (the shared engine and the video hero) and `references/motion-and-proof.md` (the whole-site motion tiers, the role proof and the look previews). For the flip-dot wall read `references/flip-dot-wall.md` instead of the first and third. For a new scene also `references/custom-scene.md`. Design references: `../portfolio-orchestrator/references/design-sources.md`. Copy rules live in `../qa-readiness/references/copy-rules.md`; design rules in `../creative-direction/references/design-direction.md`.

**Inputs:** `content/site.json`, `content/projects.json`, `.portfolio/asset-manifest.json`, `data/github.snapshot.json`, `.portfolio/design-package.md`.

## Architecture (fixed)

- Next.js 15 App Router, TypeScript strict, `output: 'export'`, `trailingSlash: true`, `images.unoptimized: true`. The result is `out/`, deployable to any static host by hand.
- No server features: no server actions, route handlers, middleware, ISR, or `next/image` optimisation. Contact is mailto, a form service endpoint (plain `<form action>`), or links.
- **The hero** is one of four modes, chosen by `heroMode` in the asset manifest: `procedural` (default; `ProceduralHero` plus the lazy `hero/HeroScene`), `video` (`ScrubHero`), `still`, `css`. All share the caption bands, the legibility layers and the static fallback.
- The flip-dot wall is one plain WebGL canvas behind the page and has no 3D dependency. The rest of this list is about STRATA.
- Client islands: `ProceduralHero` or `ScrubHero`, `CoreSample`, `MotionRuntime`, `DepthReadout`, and `EventPipeline` when the role proof is the event pipeline. Everything else is server-rendered HTML. The WebGL scene is a dynamic import (`next/dynamic`, `ssr: false`) requested after first paint, so it is not in the initial JS.
- Dependencies: Three.js and React Three Fiber (exact versions pinned in `templates/package.json`) are the only heavy ones. No GSAP, Lenis, framer-motion or Mermaid: they cost budget and smooth-scroll libraries fight the scroll lerp.
- Fonts via `next/font/google` (self-hosted at build; the first build needs network, or switch to `next/font/local`). Metadata API with `metadataBase` from `NEXT_PUBLIC_SITE_URL`; `sitemap.ts` and `robots.ts` are `force-static`; JSON-LD Person on the home page; Open Graph image = the hero ending frame. Images through `components/Picture.tsx`.

## build-scaffold

1. `node scripts/scaffold.mjs --root $SITE --theme <descent|flip-dot>` (from this skill's folder; a custom scene starts from `descent`). It never touches `content/`, `data/`, `public/` or `.portfolio/`, and never replaces a file that was edited unless you pass `--force`, which keeps a `.bak`. `--sample` adds a fictional person's content, only for trying a theme in an empty folder.
2. `npm install` (pins exact versions, writes the lockfile). In the background `npx playwright install chromium` (QA and `hero-capture` need a browser).
3. With no manifest yet the loaders fall back to `css` mode, so the app already builds. Run `npm run typecheck && npm run lint && npm run build` to prove the scaffold, then write the marker `.portfolio/scaffold.json` (`{ "template": "<theme id>-2", "at": "<ISO time>" }`) and `runstate.mjs done build-scaffold`. (The marker keeps later tuning of the source files from marking this step stale.)

## Motion tier and role proof (build-wire)

Read `motion.tier` and `proof` from `content/site.json` (the creative step set them from the user's answers). Read `theme` too: `flip-dot` brings its own page and motion, so skip the STRATA vocabulary below. Any id other than `descent` turns off the contour backdrop, margin traces, depth readout and numbered layer labels, and needs its own scene (`references/custom-scene.md`). The templates already honour them: `html[data-motion]`, `motion.css`, `TraceMargins`, `EventPipeline`. In build-wire, check the proof section sits directly after the hero, the nav links to it, and the page under `matched` or `bold` still reads as one family with the hero. A proof other than `event-pipeline` needs a new component (see `references/motion-and-proof.md`). Never change a viewer-facing string in TSX: strings come from `site.json`.

## github-snapshot

`node scripts/snapshot-github.mjs` (reads users and repos from the intake). Unavailable repos (private or missing) are recorded as such: tell creative-direction to give that project a `selfReportedStack`. Never type a token for the user. Then `validate-contracts.mjs --stage github-snapshot` and `runstate.mjs done github-snapshot`.

## hero-capture (procedural provider only; zero credits)

`npm run capture-hero` (or `node scripts/capture-hero.mjs --points 0,1`). It installs `src/capture/page.tsx` as a temporary route, builds, serves `out/`, screenshots the frozen scene at scroll position 0 and 1 in headless Chrome (software WebGL is fine), writes `.portfolio/raw/hero-capture/poster-1920.png` and `ending-1920.png`, then removes the route, `out/` and `.next/` so nothing capture-related can ship. Takes a couple of minutes. If it fails, read its message (missing content, build error, no WebGL); fall back to `css` hero mode rather than blocking the run. The cinematic-assets skill then turns the PNGs into the poster and ending image sets. Mark done only when both PNGs exist.

## build-wire

1. Wire content: the home page and case-study template read the JSON directly. Every viewer-facing string comes from `content/*.json` verbatim; change a line in the JSON (and the package), never only in TSX.
2. Adapt the layout to the design package: section order, skeletons (no two neighbours alike), one living element per section (`data-live` plus an animation scoped to `.live`), the signature element prominent, the accent rare. New entrances go in `scrub.css` following the fixed rules (transform and opacity only, driven by `--k`, `var(--k, 1)` as the finished state).
3. Tune per band: `--sa` scrim alpha (inline style on the band, 0.62 to 0.72), `data-ramp`, `align` to keep the action lane clear. Tune the scene through `hero.scene` in `site.json`, not by editing shaders (shader edits are allowed when the look needs them; keep the budgets). Final values come from QA's flick test and worst-frame audit.
4. `npm run typecheck && npm run lint && npm run build`. All three pass with zero errors and zero warnings.
5. `validate-contracts.mjs --stage build-wire`, then `runstate.mjs done build-wire`.

**Only build-wire (and `capture-hero`, which cleans up after itself) runs `next build`.** QA tests the existing `out/`. A QA fix round = edit, `runstate.mjs invalidate build-wire`, rebuild, `done build-wire`, then QA reruns.

## Rules that are easy to break

- The scene lives only in `hero/HeroScene.tsx` and is only imported dynamically from `ProceduralHero`. A static import anywhere pulls three.js into the initial JS and fails the budget.
- Every effect that touches the scene or listeners cleans up (AbortController, `clearTimeout`, disposing geometry and materials): StrictMode runs effects twice in development.
- Gate strings: `src/lib/gates.ts` `HERO_GATES` and the five-query `@media` list in `scrub.css` stay identical (QA checks). The procedural gates are different on purpose (see `procedural-scene.md`).
- The decorative hero is `aria-hidden`; captions carry the meaning. The scene never receives focus.
- Strata render only from `strataFor()`. Never hardcode a percentage, star count or metric.
- The portrait component stacks two copies of the same files; never add a filter, overlay or crop that changes the photo itself.
- Never crop, blur or cover a watermark on any media. A clip with one is not a hero source.
- Never put a dynamic style on an element that also runs a `forwards` animation; never overwrite `el.style.transition`; masked text needs descender room; size text in `ch` on the text element itself.
- No em dashes in viewer-facing copy.
- Every moving rule is inside `@media (prefers-reduced-motion: no-preference)` and scoped to `html[data-motion]`; reduced motion shows the finished page.
- The role proof never calls a real server and always carries its simulation disclaimer.
- **Fonts: measure, then choose.** One variable file for all text: preload it (the headline moved when it arrived late, CLS 0.059, and 0 with preload). Several families: font preloads compete with the render-blocking CSS under Lighthouse's slow-network simulation (mobile LCP went from about 2.6 s to 0.76 s with `preload: false` on the display and body faces). Check CLS after either choice.
- Text links have a hover colour. A link on a filled shape needs its own, or the label disappears into the shape.

## When something breaks

`references/troubleshooting.md`.
