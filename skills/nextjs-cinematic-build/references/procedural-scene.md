# The procedural STRATA scene

Files: `src/components/ProceduralHero.tsx` (the wrapper: gates, scroll, captions), `src/components/hero/HeroScene.tsx` (the lazy WebGL scene), `hero/shaders.ts` (GLSL), `hero/path.ts` (camera profile, quality tiers), `src/lib/gates.ts` and `src/lib/bands.ts` (shared), `src/capture/` and the project's capture script (static frames; source `templates/scripts/capture-hero.mjs`).

## How it works

- **A pure function of progress.** Scroll progress `p` (0 to 1) through the pinned hero sets the camera height along a lookup-table profile (ease in over 7 percent, steady fall, decelerate from `decelFrom` to a near rest), the camera pitch (angled at the start, straight down by 85 percent), and the haze beat (a bell curve at `hazeAt`). Scrolling up replays it backwards exactly. A slow ambient clock (30 fps at most, only while visible) animates the pulses, particles and core shimmer.
- **Geometry, all generated.** One displaced cylinder is the shaft wall (sedimentary strata bands plus two scales of procedural circuit traces); N horizontal slabs with a hole (instanced quads, discarded outside the annulus) pass the lens, each with a glowing rim and its own traces; an icosahedron is the core with a camera-facing additive halo; points drift through the shaft; a full-screen veil does the haze. No textures, models or fonts are loaded.
- **A calm lane for the words (law 7).** The active caption's side and opacity are passed to the scene (`laneRef`); the wall, slab, particle and haze shaders dim their own light inside an ellipse over the text column (about 86 percent at the centre), and stay bright elsewhere. The settle headline gets a lane in the sky above the core; the camera finishes tilted forward so the core rests low in frame. This, plus the CSS scrims, is what passes the worst-frame legibility audit.
- **Lighting is analytic.** A "headlamp" falloff from the camera, a warm falloff from the core, exponential-squared fog, and a light filmic curve. No real lights, no shadows, no post-processing library.
- **Render policy.** `frameloop="demand"`: a frame is drawn only when the parent invalidates it (scroll, through the shared dt-normalised lerp that rests when converged) or the ambient timer fires. Hidden tab, off-screen hero, reduced motion: nothing draws.

## Quality tiers (`pickTier()` in `gates.ts`, numbers in `hero/path.ts`)

| Tier | When | Pixel ratio | Octaves | Particles | Slabs | Wall mesh |
|---|---|---|---|---|---|---|
| high | 8 or more cores, 8 GB or more, width at least 1280, fine pointer | up to 2 | 4 | 1400 | 16 | 128 x 220 |
| medium | other desktops | up to 1.5 | 3 | 800 | 13 | 96 x 160 |
| low | coarse pointer (phones, tablets) or width under 768 | 1 | 2 | 380 | 10 | 64 x 110 |

A performance guard drops one tier when the median of 40 ambient frames exceeds about 58 ms (under 17 fps), and falls back to the static hero when the lowest tier is still too slow. The guard is off when `window.__HERO_QA__` is set (QA runs on software GL).

## Gates (different from the video hero on purpose)

Nothing is downloaded for the scene itself, so phones run it live. The static hero shows only for: reduced motion (CSS media query, works without JS, and live in JS both directions); no WebGL; Save-Data; a lost GL context; a device that stays too slow at the lowest tier. The server HTML carries the poster image (the LCP element), the captions and the settle band; the static hero image is lazy so it downloads only when shown. Band one's headline is in the server HTML and visible immediately (the LCP element is text, about 0.8 s on simulated mobile). The scene chunk loads on the first sign of life (scroll, wheel, pointer, touch or key) or after 6 seconds, never in the critical path; shaders compile with `compileAsync` (parallel compile) so the main thread does not stall; the scene fades in over the poster (its first frame, so nothing visibly changes) when the first frame has drawn (`.scene-ready`), and is unmounted entirely when reduced motion turns on (frees the GPU context). Off-screen scrolling never drives a WebGL frame.

## The static frames

`capture-hero.mjs` renders the real scene (frozen clock, high tier) at p=0 (the poster) and p=1 (the ending, which is the static hero and the Open Graph image). Re-run it after any change to the scene, palette or `hero.scene`, then rerun `assets-process`.

## Tuning recipes

| Goal | Change |
|---|---|
| Fresh composition | `hero.scene.seed` |
| Calmer or busier | `hero.scene.plates`; trace density in `circuit()` (the `.32` run thresholds in `shaders.ts`) |
| Brighter or darker overall | `lit = base * (.1 + 1.1 * lamp)` in the wall and plate shaders, and `uFogDensity` in `HeroScene.tsx` |
| Softer haze | the `.75` factor on `uHaze` in `HeroScene.tsx` and `HAZE_FS` intensity |
| More dramatic core | `CORE_FS` intensity, `HALO_FS`, `CORE_Y` distance in `path.ts` (farther = smaller) |
| A text band is hard to read | raise that band's `--sa`, or move it to the calmer side (`align`) |
| Too heavy on a phone | lower the `low` tier numbers in `path.ts` |

## Limitations (be honest with the user)

- Stylised and graphic, not photoreal. It will not match an AI-generated photoreal clip.
- First pass of art direction: traces read as circuit-like segments, with some rectangular patching on plates and ledges. Fine for atmosphere; a dedicated art pass could refine it.
- The WebGL chunk is about 250 kB gzipped (Three.js plus React Three Fiber plus the scene), loaded after first paint. Raw Three.js without React Three Fiber would save roughly 50 to 100 kB; the template keeps R3F for clarity.
- Needs WebGL. About one visitor in a hundred sees the static hero instead; it is designed to look complete.
- Software-rendered environments (CI, some VMs) run it slowly; that is why QA disables the guard.
- Blender assets (models or baked textures) are not loaded by the scene; Blender is supported as a rendered-video provider.
- Safari and Firefox are untested here (Chrome only); the techniques used are standard WebGL 2.
