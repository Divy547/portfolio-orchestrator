# The Hero-Video Laws and Prompt Construction

> Applies to any generative hero provider (a clip dropped in from a web tool, or Higgsfield). The default procedural hero is built from code instead: its equivalent of these laws is in the build skill's `procedural-scene.md` (the same motion rules, expressed as camera path and shaders).

Design every shot by these laws before any credit moves. Each came from a real build that succeeded because of it or failed without it.

## The laws

1. **The motion agrees with the scroll.** Scrolling down must read as going down, opening up or arriving: a descent, a pour, an approach. A subject flying up while the visitor scrolls down fights the page and loses.
2. **One subject, one continuous motion, no cuts.** Never ask AI video to turn one thing into another; transformations are the hardest shot and burn money. If unavoidable, hide the swap inside a flash or haze beat on one unbroken trajectory, and expect retries.
3. **Lock the path, free the body.** The trajectory is rigid, but the scene stays alive: drifting particles, shifting light, small movement. A frozen subject on a clean path reads as dead footage.
4. **Plan the ending first.** The final frame is where the page rests. Write it explicitly as a composed arrival with generous margin above and below (the nav sits over the top; cover-cropping eats edges on wide or short screens). A full-bleed texture ending is text-safe everywhere. Verify the ending with the header mocked over it at a wide and a short window.
5. **Choose forgiving subjects.** Light, particles, mist, fluids, abstract structure render beautifully. Anything whose anatomy everyone knows up close (hands, keyboards, faces) shows its errors instantly. For the portfolio this is absolute: no people, no faces.
6. **Prefer a vertical motion axis.** It maps one to one onto scrolling in both directions.
7. **Compose for the layout.** Decide where the action sits and leave calm regions where captions live. The action lane stays clear; words flank it.
8. **Sell the boundary crossings.** Passing through haze, glass or a surface needs the physical lens moment written in: a beat of blur, particles across the lens. A clean pass reads as fake.
9. **Feature objects close or not at all.** A generic object at distance reads as a placeholder. Abstract worlds avoid the problem.
10. **Text over footage earns its legibility.** Every band gets the four-layer legibility system and passes the worst-frame audit (implemented in the build template, audited in QA).
11. **Pace text in scroll distance, not seconds.** Long fully-visible plateaus, short eased ramps, validated by the flick test (QA).
12. **The standing guards.** Every prompt: "No text, no logos, no lettering anywhere." and "No people, no faces, no human figures." Decline generator presets. Never build around footage that failed inspection.

## Start-frame template (image, 16:9, 2k)

```
[SUBJECT] at [POSITION IN FRAME], composed as the first moment of a motion that will
[ONE-SENTENCE JOURNEY]. [LIGHTING: source, direction, mood]. [PALETTE: the brand colours
described as materials and light, not hex codes]. [ATMOSPHERE: the ambient life]. The
scene continues edge to edge; the calmer regions at [WHERE CAPTIONS LIVE] are part of the
same world: soft shadow, receding depth. Cinematic, photorealistic, 16:9. No text, no logos,
no lettering anywhere. No people, no faces, no human figures.
```

**The negative-space trap.** Never name empty space as darkness or emptiness ("empty darkness left and right" paints literal black side panels). Describe one continuous world with calm regions.

**The symmetry trap.** "Centered" is not enough: say the subject bisects the frame, the same distance from the left and right edges; describe both halves as one identical treatment; ban bright objects on either side.

## Video template (image-to-video, 1080p, 6 seconds, no audio)

```
One continuous shot, no cuts. [SUBJECT] [VERB: descends, approaches, assembles] from
[START STATE] to [END STATE] along [EXPLICIT TRAJECTORY: straight down the center of
frame]. The scene stays alive: [AMBIENT LIFE]. [BOUNDARY MOMENT if any: a beat of blur,
particles across the lens]. The shot ends at rest: [THE COMPOSED FINAL FRAME, fully
described]. No text or lettering anywhere. No people, no faces, no human figures.
```

Generate at 1080p, never 4K: the web encode compresses it anyway and 4K multiplies cost.

## STRATA reference prompts (adapt, do not paste blindly)

Start frame: "A vast abstract canyon of luminous circuit traces stacked in horizontal strata like geological layers, seen from directly above the top layer, composed as the first moment of a slow vertical descent straight down the center. Cool violet and pale gold light running along the traces like thin-film interference on silicon, deep graphite-indigo between the layers. Fine particles drift in the air. The layers continue edge to edge; the left and right thirds are calmer, receding strata in soft shadow. Cinematic, photorealistic, 16:9. No text, no logos, no lettering anywhere. No people, no faces, no human figures."

Video: "One continuous shot, no cuts. The camera descends straight down the center through stacked strata of luminous circuit traces, layer after layer passing the lens. The light stays alive: pulses travel along the traces, particles drift. Midway the camera passes through a thin layer of haze, with a beat of soft blur and particles streaming across the lens. The shot ends at rest, hovering above a single glowing core embedded in the deepest dark layer, the core centered with generous calm space above and below, faint strata receding into darkness around it. No text or lettering anywhere. No people, no faces, no human figures."

## Chaining (Tier 2)

1. Generate and inspect segment 1 alone.
2. Grab its final frame as a full-quality PNG (`media.mjs frame --at end`).
3. Upload it through the bound upload roles; the confirmed reference becomes the next segment's start image.
4. The next prompt continues the motion: same heading, speed and light, picking up exactly where the last rested. If a segment ends near-black, the next prompt states what grows out of that frame.
5. Inspect each segment separately; a rejected segment is one re-roll, not a redo.
6. Only the final segment gets the composed resting ending; middle segments end mid-motion.
7. **Seam law:** fine texture does not carry across generations. Land every seam inside motion or a haze beat, never rest-to-rest on detailed texture. Rescue: the crossfade join.

Abstract worlds are the chaining reliability champions: no anatomy for a continuation to get wrong.

## Re-roll prompt adjustments

A re-roll changes one thing tied to the failed check (move the subject, strengthen a guard, rephrase a negative space) and is written to `.portfolio/review/<asset>-v<n>.txt`, never into the plan. A job flagged by the safety filter on an innocent abstract shot: rewrite in plain product-photography words, objects not sensations, same shot design.
