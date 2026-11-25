# The procedural STRATA hero: how to specify it

The default hero is a WebGL scene built in code (Three.js and React Three Fiber, no external assets). You do not write prompts for it; you choose a palette, a pacing and a scene config, and make the copy and the picture agree.

## What the visitor sees

A camera falls straight down a shaft of dark layered rock whose strata glow with circuit-like traces (violet and gold). Horizontal slabs with a bright rim pass the lens one after another ("layer after layer"). Roughly halfway a veil of soft haze washes across the lens and clears (the quiet beat). The fall decelerates and settles above a single glowing core, centred, with the strata rings receding around it. Scrolling down is going down, up is going back up, at any speed.

| Scroll progress | The picture | Good copy job |
|---|---|---|
| 0 to 0.2 | Angled view into the shaft, first slabs close | The hook: who the person is |
| 0.2 to 0.45 | Steady fall, slabs and veins streaming past | What they build, concretely |
| about 0.5 | The haze beat | The one quiet line: a belief or a constraint, not a feature |
| 0.55 to 0.8 | Looking straight down, rings converging | The proof or the how |
| 0.82 to 1 | Deceleration, core centred, calm | The settle: the headline and the call to action |

The band map in `site.json` should line up with this (the validator does not enforce it; the flick test and the legibility audit do).

## What you can tune (`hero.scene`, all optional)

| Field | Range | Effect |
|---|---|---|
| `seed` | 0 to 1e6 | Different plate spacing, hole sizes and trace layout. Change it to get a fresh composition without touching anything else |
| `plates` | 4 to 24 | How many slabs pass the lens (the device tier trims it: 16 high, 13 medium, 10 low) |
| `hazeAt`, `hazeWidth` | 0.1 to 0.9, 0.02 to 0.3 | When the haze beat peaks and how wide it is. Put it between two bands, where no caption is fully visible |
| `decelFrom` | 0.4 to 0.95 | Where the fall starts to settle. Keep it at or below where the settle band starts (default band starts at 0.82) |
| `fog` | 0.5 to 1.6 | Fog density multiplier. The brief's mood: calm about 1.25 (denser), cinematic 1, intense about 0.7 (clearer) |
| `haze` | 0.5 to 1.4 | Haze beat strength (calm 1.1, cinematic 1, intense 0.85) |
| `heightVh` (in `hero`) | 300 to 1000 | Scroll distance. 400 is a quick fall, 600 to 800 gives each beat room |

## Palette

The scene colours come from `tokens` in `site.json`: `accent` is the violet traces, `accentAlt` the gold traces and rim glow, `canvas` is the fog and rock tint. Keep the canvas dark (never pure black), the two accents clearly different in hue, and check text contrast against the worst frame (QA does).

## The look reference

The scene was designed against an AI clip (Google Veo, through Flow) used only as a visual reference; it is not part of the skill and never ships, because it carries a visible watermark. What it established, and the scene recreates in code:

- Palette: deep plum-indigo rock (about #1c1420 darkest, #3e2b3d mid, #5c466b violet haze) with hot gold and violet light running along cracks and traces.
- Structure: a tall canyon of vertical rock columns with glowing veins, haze drifting between layers, and an ending that funnels into a ringed tunnel around a bright core.
- Motion: one continuous descent, no cuts, a mid-journey haze, deceleration to a centred core.

The procedural version is more graphic and less photoreal than the clip; say so to the user if they expect photographic rock. If they want that look, the honest options are the optional providers (a watermark-free clip, or Higgsfield), not editing a watermarked clip.

## Static fallback copy

The static hero (reduced motion, no WebGL, Save-Data, slow devices) shows the captured end frame (the core) with the `hero.static` headline, sub and call to action. Write it to stand on its own with no journey behind it.

## Do not

- Do not specify faces, people or recognisable objects in the scene (there are none by design).
- Do not rely on the scene to carry meaning that the captions do not; the scene is atmosphere, the words are the message.
- Do not exceed five bands: the flick test fails crowded bands, and the fix is merging them, never shrinking ramps.
