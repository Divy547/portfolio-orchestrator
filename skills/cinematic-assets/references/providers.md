# Hero providers

The hero is one of four things. Pick with `runstate.mjs provider <name>`; the site always ships, and any optional provider that fails falls back to `procedural`.

| Provider | Look | Cost | Risks |
|---|---|---|---|
| `procedural` | Graphic and luminous: strata, circuit veins, a glowing core. Stylised, not photoreal. | 0 | Needs WebGL (static fallback otherwise); art direction is code |
| `file-drop` | Photoreal AI footage from a tool the user already has | the user's plan credits | Watermarks on some plans; terms vary; region and plan limits |
| `blender` | Whatever the user models | 0 | Needs a Blender scene and render time |
| `higgsfield` | Photoreal AI footage | credits under the ledger and cap | Needs the connector; tool names must be discovered at runtime |

## Watermark and licence gate (file-drop, higgsfield)

A clip is usable only if all of these hold. Never "fix" a failing clip by cropping, blurring or masking.

1. No visible watermark, logo or label in any frame (look at `watermark-corners.png`; the script cannot promise it).
2. The tool's terms allow the output on a public portfolio for this plan. If the user could not find a clear sentence, treat it as unclear and say so.
3. At least 1080p (a 720p clip is a last resort), at least 5 seconds, starts on the user's image, no cuts, no text or faces.

A reference measurement (Google Flow, Veo 3.1 Quality, AI Pro plan, Frames to Video, 16:9): 1920x1080, 7.85 s, 24 fps, audio included (strip it), 19 MB, about 100 credits per clip. It failed gate 1: a visible "Veo" mark bottom-right on every frame. A clip like that may stay in the user's own files as a **look reference only**; it never ships. Policy reports (2025) say the visible mark is exempt only on Google's top tier; confirm current policy before relying on any plan.

## file-drop procedure

1. creative-direction writes `.portfolio/prompts/start-image.txt` (for the user's image generator: 16:9, highest resolution, no text, no people, calm sides) and `.portfolio/prompts/motion.txt`.
2. Settings checklist for Google Flow, if that is the tool: Frames to Video, the start image as the **first frame**, Veo 3.1, 16:9, one output per prompt, the longest duration, no Extend, highest download resolution, **read the credit cost on the button before clicking**. Note credits before and after. Other tools: first-frame image-to-video, 16:9, 1080p or higher, one output, longest duration, no watermark option.
3. The user downloads the original file (not a screen recording) and drops both files in `.portfolio/inbox/`.
4. `media.mjs inspect`, look, then `media.mjs scrub --confirm-clean --provenance file-drop`.
5. Re-rolls are the user's call and spend the user's own credits; budget two to three attempts. A cheaper fast model is fine for tests; use the best model for the final clip.

## blender procedure

Render a 1920x1080 sequence at 24 fps, 5 to 8 seconds, a steady vertical move that ends at rest above the focal element, Filmic or AgX, no baked text. Output PNG frames named `frame-0001.png` (or set `--pattern`). `media.mjs sequence --dir <frames> --fps 24` then `inspect` then `scrub --confirm-clean --provenance blender`. Keep the render free of any Blender watermark or overlay. Blender can also supply textures for the procedural scene; the build template does not load them yet (see the build skill's limitations).

## higgsfield procedure

See "The paid-call wrapper" in `SKILL.md`, `prompt-laws.md` for prompts and chaining, and `../portfolio-orchestrator/references/run-protocol.md` for the tool roles, ledger and resume rules. Unchanged from the original workflow.
