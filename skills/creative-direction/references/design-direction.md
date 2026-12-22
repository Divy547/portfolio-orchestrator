# Design Direction

This file is about STRATA, one of the two ready themes. The flip-dot wall has its own guide (`../../nextjs-cinematic-build/references/flip-dot-wall.md`). If the user picked any other theme than STRATA, use only **The design bar**, **The stack section** and **The role proof** from this file, and take the rest from `theme-options.md`.

## The ready-made theme: STRATA, "built all the way down"

A vertical descent through the software stack. Scrolling down literally goes deeper: interface, logic, memory, metal, core. The motion agrees with the scroll (law 1) on a vertical axis (law 6).

**The hero (default: procedural).** A WebGL scene built in code: a camera falls straight down a shaft of dark layered rock whose strata glow with violet and gold circuit traces, slabs with bright rims pass the lens one after another, a veil of haze washes across the lens mid-journey, and the fall decelerates to rest above a single glowing core with the strata rings receding around it. Pure light and structure: no people, no text, no downloads, no watermark. The action lane is the vertical centre; captions live left and right. Specified in `procedural-hero.md`.

**Optional photoreal hero.** A clip the user generates elsewhere (file-drop), a Blender render, or Higgsfield, with the same story: an even descent, one haze beat, an ending at rest above the core. It must pass the watermark and licence gate in `../../cinematic-assets/references/providers.md`; a clip with a visible watermark is never used, cropped or masked. A chained three-segment variant (Interface bright and dense, Logic branching and slower, Metal dark crystalline, seams inside the haze beats) is possible only with Higgsfield.

**The page.**

| Section | Layer | Content |
|---|---|---|
| Hero bands | interface → core | 3 to 5 short lines about what the person builds, ending on the settle line ("I build all the way down." is the reference) |
| `core` | core | The real portrait and who they are, first person, plain |
| `work` | strata | Flagships as core samples (signature element), other projects as compact samples |
| case study pages | the five layers | Interface, Logic, Memory, Metal, Core (see `case-study.md`) |
| `experience` | bedrock | Roles from the résumé, sourced |
| `contact` | surface | One call to action |

**Signature element: core samples.** Each project is a vertical cylinder cut through its stack. Its bands are the repo's real language percentages from `data/github.snapshot.json` (verified, as-of dated, linked to source). Self-reported stacks render hatched and labelled "self-reported". Test of a signature: remove it and the page meaningfully changes.

**The one interaction: extract the core.** Press and hold a flagship's core sample: it rises out of the ground, progress builds while held, releasing early eases it back down (never snaps), completion unfolds its layers into the case-study entry. Keyboard: Space or Enter held. Reduced motion: instant final state.

**One environment.** A fixed background of topographic contour lines drifting over 60 seconds or more, whisper-level. A mono depth readout in the nav (`depth 03 / logic`), updating at most 10 times a second and only on change. A faint stack-trace rail on wide screens (`at Work.render (strata:3)`), hidden on short or narrow screens.

**Palette.** One option, thin-film interference on silicon wafers, for a user who picks violet and gold. It is not the default: use the user's own colours, or offer palettes that differ in kind.

```
canvas #10121B   panel #181B28   line #2A2E40
text #E6E4EE     textSecondary #9A98AE
accent #9B8CFF   accentAlt #E7C36A   (iridescent violet→gold sheen, CTA and focus only)
scrim 5,6,12
```

**Type.** Display: Bricolage Grotesque (condensed widths, 600/800). Body: Hanken Grotesk (400/600). Mono: Martian Mono (400). All via `next/font`, trimmed to the weights in use.

**Portrait treatment (CSS only, the photo is never edited).** Revealed bottom-up on scroll like a core being extracted (clip-path driven by the section's entrance), framed by contour lines. A duotone in palette tones is an SVG filter applied in CSS; hover or focus lifts the filter to show the untouched photo. The photo shows the person as they are; the treatment never alters features.

**Mobile.** The procedural scene runs live at a lighter quality tier (fewer layers and particles, pixel ratio 1), because nothing has to be downloaded. The composed static hero (the captured core frame, captions visible) replaces it for reduced motion, no WebGL, Save-Data, a lost GL context, or a device that is still too slow at the lowest tier.

## The design bar (what keeps it from looking AI-made)

- Commit to one direction from the subject's world; palette, type, motion and imagery all serve it.
- One signature element gets the boldness budget; everything else stays quiet.
- No two adjacent sections share a layout skeleton.
- Banned as default reaches: cream + serif + terracotta; near-black + acid green; near-black + warm amber + high-contrast serif; hairline-border brutalism; Inter or Roboto as display. Allowed only when they genuinely are the subject's world, said out loud.
- The house rules in `house-rules.md` apply: no default purple, neon or glow, no labels above headings that add nothing, no numbering without a sequence.
- The page has one theme from the opening to the footer. A strong hero followed by plain, unrelated sections is a failure.
- The accent appears in rare doses: CTA, focus states, one or two moments of emphasis.
- The canvas is never pure `#000` or `#fff`.
- Whole-site motion follows the user's choice (`motion.tier`), never a fixed taste. `calm`: whisper level, self-drawing lines, one living element per section. `matched` (the recommendation when the hero is animated): the page uses the hero's vocabulary, so a visitor who loved the descent does not meet a flat page below it. `bold`: matched at 1.5x amplitude. Whatever the tier: transform and opacity (plus one short blur on headings), easing on everything, reduced motion shows the finished page, never overwhelming.
- The echo principle: each hero band's text entrance does what the footage is doing at that moment (falling footage, drift-down words; the haze beat, blur-to-sharp; the arrival, the staged rise).
- The developer-portfolio clichés are banned too: terminal-typing heroes, floating tech-logo clouds, skill bars with percentages, "Hello World" openers, matrix rain. A fake terminal is decoration that claims skill; the role proof is a working model of the person's real system, which is the opposite, and is allowed and encouraged.

## Whole-site motion (the matched vocabulary)

The hero sets a language; the page continues it. In `matched` and `bold`:

| Hero move | The same move in the page |
|---|---|
| Traces running along the shaft | Circuit traces with travelling pulses down both margins (wide screens), and a lit slab rim that sweeps in at the top of every section |
| Slabs with a bright rim passing the lens | The rim line carries a spark across the section edge once |
| Caption entrances (depth, drift, rise) | Section headings arrive from depth (blur to sharp, rise); body copy follows in a short stagger |
| The haze beat | Reserved for the hero; the page never repeats it |
| The core's glow | Light climbs the core samples (brighter while held); the call to action breathes; timeline dots ring once |
| The fall | The contour layer follows the page's scroll depth (`--scroll-p`) |

Rules: one decorative layer per idea (no stacking), nothing loops while off screen (`data-live`), phones keep the margin traces off, and every moving rule sits inside `prefers-reduced-motion: no-preference`. The role proof (below) is the one element that is interactive rather than decorative.

## The stack section (skills)

Plain text in rows reads like a résumé pasted onto a page. The skill offers a style and recommends the one that shows how the pieces fit. `sections.skills.style`:

| Style | Status | What it is | Verdict |
|---|---|---|---|
| `map` | **Built, recommended** | An interactive architecture map: the role at the centre, one node per skill group around it, connections drawn like the hero's traces. Hover, focus or tap a node to read its technologies in a panel. Technologies carry a project tag **only where that repo's code shows them**. | Best fit for backend and systems roles: it shows relationships, reuses the hero's vocabulary, costs almost nothing (SVG and CSS, a few lines of JS) and degrades to a button grid on phones and a full list without JS. |
| `dial` | Built, flip-dot theme only | Skills stand round a dial and every project pulls out its own shape. Each name is a real button; it plays by itself until someone takes over. | The best one on the wall. Needs tags on most skills, or the shapes say nothing. |
| `rows` | Built | Plain grouped text in rows with chips. | Safe, quiet, fastest. Pick it when the person wants the page minimal. |
| capability cards | Not built | Large editorial cards per group with expandable details. | Good for roles with less structure to show. Risk: it repeats the project cards' skeleton right above it. Build as a new component if asked. |
| 3D floating ecosystem | Not built | A second WebGL scene of floating objects, parallax, mouse interaction. | Highest cost and lowest clarity: a second GL scene competes with the hero for the frame and battery budget, hurts Lighthouse and phones, and says little about what the person knows. Offer only as `custom-scene` work, with those costs stated. |
| terminal interface | Not built | A command-line styled interface with animated commands. | The terminal-typing cliché the design bar bans: it claims skill without showing it. Only worth considering as real output from the person's own tools, and even then it is hard to scan. |

Rules for `map`: 3 to 8 groups (6 is the sweet spot), 3 to 8 technologies per group, a `hub` label that is the role, never a skill the person did not claim, and a tag in `items[].in` only after reading the repo (a dependency, an import, a README feature or a script; never from memory or the résumé alone). Untagged items are still the person's own claims, labelled with their source.

## The role proof

A viewer must see what the person does within seconds, from something that is the work (`role-proof.md`). For a backend engineer that is the event-pipeline simulation placed directly after the hero. It is the page's second signature moment: it earns its place because removing it makes the page a list of claims.

## Inspection runs both ways

When delivered footage improves on the storyboard (a better composition, an unplanned detail), flex the band map and layout to feature it. If the ending's core lands off-center, move the settle text to honour it.
