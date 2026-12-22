# The Design Package (`.portfolio/design-package.md`)

The human-readable record of every creative decision, shown in summary at Approval A. The machine-readable copy lives in `content/site.json` and `content/projects.json`; the package explains it. Write these sections, in order:

0. **The user's brief.** The answers to the look-and-feel questions, verbatim (theme, mood, palette, speed, text side, references, avoid list, motion tier, role proof), and for each one how it was honoured or why it could not be. Defaults taken because the user said "you decide" are listed here.
0b. **Theme options.** The ideas offered, the one chosen, and why it belongs to this person. The references used, with the one thing taken from each. The other idea in a sentence, in case the user changes their mind.
1. **Premise.** One paragraph built on one idea from the person's world (STRATA: "all the way down"). Every section serves it; a section that does not, goes.
2. **Concept and storyboard.** What the visitor sees as they scroll and the exact final frame. For the procedural hero: the scene config (`hero.scene`), what the picture does at each band, and the final frame (the core). For a chained external clip (higgsfield only): one row per segment with world, camera motion, boundary moment, final frame (the next segment's start), and where text lives. State any deviation from STRATA and why. For a custom scene: its stops, camera path, still state, and everything that is new build work.
3. **Palette tokens and type trio.** The token table from `site.json` with one line on where each colour comes from in the footage; the three faces with weights.
4. **Band map.** One row per band: range (starting point, validated later by the flick test), footage moment, copy (verbatim), entrance, text side.
5. **Static-hero copy.** Headline, subline, CTA for phones and reduced motion.
5b. **Motion.** The tier and what it adds across the page (traces, slab sweeps, heading entrances, light in the samples), and what stays still.
5c. **Role proof.** What it simulates, the repo files its rules were read from (with the constants), what it leaves out, and the disclaimer line.
6. **Sections.** Order, layout skeleton per section (no two neighbours alike), the one living element per section, where the portrait sits and its treatment.
7. **Signature element and the one interaction.** How core samples are drawn from verified data; the extract-the-core mechanics.
8. **Case-study outlines.** Per flagship: the five layers in one line each, the decisions, the excerpts chosen, and every claim you could not source (left out).
9. **Hero source and cost.** The provider (procedural by default: cost 0, no assets, cap 0). For higgsfield: each asset, model, quote and quote source, the video-model comparison, re-roll reserve and total cap. For file-drop: the prompts and the settings checklist. Always: the hero mode target and the degraded modes (what ships if an optional provider fails: the procedural hero).
10. **Contact handling.** mailto, form service, or links only, and where a visitor's message actually ends up.
11. **Copy gate line.** Every viewer-facing line in `site.json` and `projects.json` ships verbatim and must pass the QA copy gate. Deliberate brand devices (a designed triplet, a planned staccato line) are craft and are listed here so the gate's reviewer keeps them.

Numbers in this package (band ranges, hero height) are starting points. The flick test and the worst-frame audit in QA may move them; when they do, update `site.json` and note it here.
