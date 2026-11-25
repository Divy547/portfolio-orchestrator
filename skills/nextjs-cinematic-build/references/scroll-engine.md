# The Scroll Engine: why each rule exists, how to tune it

> This file describes the shared engine and the **video** hero. The default **procedural** hero reuses the same caption bands, lerp, legibility layers and motion system (`src/lib/bands.ts`); its scene, gates and tiers are in `procedural-scene.md`.

Implemented in `templates/src/components/ScrubHero.tsx`, `templates/src/styles/scrub.css` and `templates/src/lib/gates.ts`. Every rule either created the polish or prevented a bug that shipped in a real build.

## Structure

A tall section (`--hero-h`, default 400vh for a 6-second shot, about 1000vh for an 18-second chain) holds a sticky full-viewport stage. Scroll progress through it maps 0 to 1 and drives video time. The page settles exactly when the video reaches its composed ending. Under-sizing a long journey makes every caption flash past no matter how the bands are tuned.

## Loading: the Blob rule

Many hosts lack HTTP Range support; without it every seek clamps to zero on the live site while working locally. So the video is fetched whole as a Blob and played from an object URL. It streams behind an SVG ring (radius 20, circumference about 126, driven by `--ld`), starts only after the poster has loaded (or 4 seconds pass), uses `priority: 'low'`, and has a 20-second no-progress watchdog that aborts into the still fallback. A stuck ring is worse than no ring.

The variant is picked by viewport width times device pixel ratio (capped at 2): the 1280 file for most laptops, 1920 for large or dense screens.

## Smoothness

- **dt-normalised lerp:** `shown += (target - shown) * (1 - (1 - 0.16)^(dt/16.667))`. A plain per-frame constant converges twice as fast at 120Hz. Tune 0.16 by feel while scrubbing.
- **The loop rests** when converged and when the hero is off-screen (IntersectionObserver). Free-running loops waste battery.
- **Gated seeks:** never write `currentTime` while a seek is in flight; keep only the newest target; one follow-up on `seeked`; reset on `error` so the gate cannot deadlock. This is the difference between smooth and choppy in Chrome.
- **Delta-gated writes:** opacity, `--k` and visibility are written only when they change (thresholds 0.004 and 0.008). Text that updates with scroll (the depth readout) is throttled to 10Hz and written only on change.
- **Compositor layer** on the video (`transform: translateZ(0)`).
- Still rough? The keyframe interval is too long: the encode must use `-g 8` (cinematic-assets always does).

## Bands (paced in scroll distance, not seconds)

Each band owns `[a, b]` of progress. Opacity uses smoothstep ramps of `min(0.02, (b - a) / 3)`; band one skips its fade-in and the last band skips its fade-out, so the journey starts and ends settled. `--k` (assembly progress) reaches 1 about 20vh into the band (`ramp` default `min(0.025, length * 0.35)`; override with `data-ramp`). Band one gets a one-time load ramp (`max(scrollK, loadK)` over 900ms) so the hero never opens on footage without words.

Starting point: a fully visible plateau of 80 to 130vh per beat. On a 400vh hero the scroll range is 300vh, so 0.02 of progress is 6vh: give Tier 1 bands at least 0.25 of progress each, or merge beats. QA's flick test is the judge: a beat that fails gets merged into a neighbour, never squeezed by shrinking ramps.

## Legibility (four layers, then the audit)

1. Always-on radial base scrim over the whole video.
2. Per-band radial scrim (`.band::before`) centred on the text side (`--sx`), riding `--k`, peak alpha `--sa` 0.62 (quiet) to 0.72 (the hook). Dies out by 76 percent so corners stay alive. For text on both sides of a centred subject, use two scrims, one per column, and leave the centre lane alone.
3. Three-layer text shadow `--tshadow` on every band; never on buttons.
4. Chip backing for small text over footage (readouts, labels).

The audit (QA) measures worst-pixel contrast under each band at 3.5:1 or better, against the worst frame of the band, never the average.

## Entrances (the echo principle)

Each band's entrance does what the footage is doing: `drift` for falling, `blur` for a haze beat, `depth` for a forward push, `scatter` for particles assembling, `punch` for an impact, `rise` for the arrival (the settle uses a staged rise: headline, then subline at k 0.66, then CTA at k 0.78). Splitting is deterministic (seeded by the text) so server and client markup match. Inventing a new entrance is encouraged; the fixed part is transform and opacity only, driven by `--k`, fully reversible on scroll-up, with `var(--k, 1)` as the finished state.

## The static-hero gates (live, in CSS and JS)

Phones, portrait tablets, coarse-pointer portrait, landscape phones and reduced motion get a composed static hero (ending frame, captions visible). The server renders both heroes; the CSS media list decides which shows; the static image uses `<source media="gates">` with a transparent fallback, so desktops never download it; the scrub poster is lazy inside the stage, so gated devices never download it; the video is fetched only by JS on the scrub path. The JS gate listens to `change` on all five queries and arms or disarms the scrub, resetting caches and re-seeking, so rotation, window resizing and reduced-motion flips never leave a blank hero.

Mobile scrub (cover-cropped) is allowed only when the encode is under about 8 MB, the action lane survives a portrait crop, and it is verified on a real phone. Otherwise ship the static hero proudly.

## Complete without the video, and without JS

Video error or watchdog: `.video-failed` hides the video, swaps the ring for a scroll chevron, and the poster plus captions carry the journey. Without JS (`html:not(.js)`), only the settle band shows over the poster and every reveal shows its final state.

## Motion system around the hero

- Nothing snaps: two easing tokens (`--ease-out`, `--ease-in-out`) everywhere; the page itself eases in.
- Entrances: `MotionRuntime` adds `.in` once; start states exist only under `.js`. Stagger 60 to 150ms; when a stagger is done, retire its delays with a selector at least as specific as the nth-child rules, or hovers lag forever.
- One living element per section at whisper level, four seconds or longer, negative delays so loops are mid-cycle at first paint, scoped to `.live` (on-screen only), paused on hidden tabs via `body.paused *` (play-state does not inherit).
- One designed interaction: extract the core (press and hold; progress builds, eases back if released early, completion reveals the case-study entry; reduced motion gets the final state).
- Only animate transform and opacity; for glows, animate the opacity of a pseudo-element carrying the shadow.
- Overflow: `overflow-x: clip` on html and body, `hidden` declared first as fallback.
- Reduced motion is complete and live: the CSS media block kills animations and transitions and shows final states; components listen for flips.

## Quality floor

Display face with character (never Inter or Roboto as display), body face, mono for labels, trimmed weights. Contrast computed: 4.5:1 body, 3:1 large text and UI borders. Landmarks, skip link, one heading hierarchy, `aria-hidden` decorations, `:focus-visible` in the accent, 44px touch targets under `(pointer: coarse)` without changing layout, baseline-aligned text rows, decorations that never collide with content and hide on short screens.
