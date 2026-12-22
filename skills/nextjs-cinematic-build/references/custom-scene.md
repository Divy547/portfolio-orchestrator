# Building a custom scene

For a `theme.id` other than `descent` and `flip-dot`. The idea, colours and stops come from the design package; `../../creative-direction/references/theme-options.md` explains how they were chosen. Everything in `procedural-scene.md` about render policy, tiers, the performance guard and gates applies to every scene. Only the picture changes.

## What stays the same for every scene

- One lazy WebGL canvas, imported with `next/dynamic`, with no textures, models or downloads.
- The picture is a pure function of scroll progress plus a slow ambient clock. Scrolling back rewinds it exactly. `frozen` fixes the clock so captures are repeatable.
- `frameloop="demand"`, three tiers, one drop per slow median, then the static image.
- It calls `onReady` after the first frame that contains the world, and `onFail` when the context is lost.
- It dims its own light inside the text lane, so words sit on a quiet part of the picture.
- It disposes every geometry and material on unmount.
- Colours come from `tokens` in `site.json`. No hex values in the scene.

## `scope: hero` (pinned in the opening)

Replace the contents of `src/components/hero/HeroScene.tsx`, `path.ts` and `shaders.ts`. Keep the exports `HeroSceneProps`, `SceneApi` and `Lane`, the default export, and the props they describe. `ProceduralHero`, `capture-hero.mjs`, the static hero and the QA tests then work without edits.

- `sceneColors()` in `content.ts` returns `violet` and `gold`. Those names are historical: they are `accent` and `accentAlt`. Add your own function if the scene needs other roles.
- The settle lane in `ProceduralHero` assumes the subject rests low with the headline above it. Change `setLane` if yours rests elsewhere.
- Add new tuning fields to `SceneConfig`. Do not reuse `plates` or `hazeAt` with another meaning.

## `scope: page` (one scene behind every section)

A backdrop component replaces `ProceduralHero`, and a transparent hero carries the captions over it.

1. **Backdrop.** `position: fixed; inset: 0; z-index: -1`, `aria-hidden`, `data-mode="procedural"`, with a `.scene-slot` inside and `scene-ready` added to the wrapper after the first frame. QA looks for those three names.
2. **Scroll to position.** Measure the top of each section, use those as anchors, and interpolate between them, so the scene stays in step at any section height. Pin the last anchor to the end of the page. Measure again on resize and with a `ResizeObserver`.
3. **Soft follow.** The camera trails the scroll with a slower lerp than the captions (about 0.065 against 0.16 per frame).
4. **Idle.** It is always on screen, so after 8 seconds without input drop the ambient clock to about 10 fps, and stop it in a hidden tab.
5. **Text.** Sections sit on solid or shaded panels that leave part of the scene clear. Frame the subject beside the panel. Avoid glass blur unless the user asks for it.
6. **Static image.** With reduced motion, no WebGL, Save-Data or a slow device, show the captured frame behind the whole page, and switch the hero to its static copy as well.
7. **Capture.** Point `src/capture/CaptureClient.tsx` at the new scene and map `?p=0..1` to its full range.

Two finished examples passed QA. The flip-dot wall is in `templates-wall/`: `src/components/wall/Wall.tsx` shows the mounting, fallbacks and pause button of a page-wide canvas, and `WallHero.tsx` the transparent hero over it. https://divy547-v2.vercel.app follows one request through a system as you scroll. Learn the wiring; do not reuse the picture for a new theme.

## The rest of the page

- `theme` in `site.json` already switches off the contour lines, margin traces, depth readout and numbered layer labels. Give the page its own ambient detail if it needs one, taken from the theme.
- `motion.css` holds STRATA's vocabulary: the lit rim, the spark, the climbing light and the glowing button. Rewrite those rules in this theme's language, scoped to `html[data-theme-id="<id>"]`. Keep the same guards: reduced motion, `data-live`, and transform and opacity only.
- Change the three `next/font` imports in `layout.tsx` to the chosen faces.
- `StrataField` still appears when there is no captured image. Run `hero-capture` so that never happens.

## Rough version first

For Approval A, build only the shapes, light, camera path and final frame, then capture `--points 0,0.5,1`. Do the shader polish, tiers and small motion after the user says yes.

## Done when

- [ ] The picture says what the design package says, with the headline covered
- [ ] It works forwards, backwards, and when scrolling very fast
- [ ] Phone: the subject sits higher in the frame, with the text below it
- [ ] The still frame looks finished on its own
- [ ] The scene chunk is within the lazy JS budget
- [ ] No word from another theme is left on the page
