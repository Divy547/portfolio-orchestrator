# Look and feel: what to ask, and what each answer builds

The user decides how the site looks and moves. The skill proposes a default for every question, marks it "(Recommended)", and never designs before the answers are in. **Ask before `creative`; never reuse the STRATA default silently.** STRATA stays the recommended default only for a user with no preference, and the design package says that was the case.

Three clickable batches after the basics (look, feel, anything else), at most 4 questions each. Batch 3 is full: motion, optional demo, stack section, project cards. Free text goes under "Other". Be honest about what is ready and what costs more time.

## Batch 2: the look

| Question | Options (first is the recommendation) | Builds |
|---|---|---|
| **Theme.** What world should the opening animation live in? | **Descent through layers (ready)**: a camera falls down a shaft of glowing strata, haze beat, core at rest. / **A new scene made for you**: a different WebGL scene written from your idea (takes longer, more risk; the build skill writes it against the same contract). / **A photoreal clip**: you or Higgsfield make it (file-drop, Blender or Higgsfield provider; must have no watermark). / Other (describe). | `brief.theme` = `descent` / `custom-scene` / `clip`; `themeNote` holds the user's words. `clip` also sets the provider. |
| **Mood.** | **Cinematic**: balanced fog and haze. / **Calm**: denser fog, softer haze, slower feel. / **Intense**: clearer air, harder contrast. | `brief.mood` → `hero.scene.fog` and `haze`: calm 1.25 and 1.1, cinematic 1 and 1, intense 0.7 and 0.85. |
| **Colours.** | **Use my brand colours**: read the colours from their project artwork, README badges or site, show the hex values and confirm. / **You choose**: pick a pairing that fits the theme. / **I'll give you colours**. | `brief.palette`. Brand colours become `accent` and `accentAlt`; the canvas stays a dark tint that is never `#000`. If the two accents are too close in hue, say so and propose the nearest clear pair. |
| **Speed.** | **Medium** (500vh) / **Slow and spacious** (700vh) / **Fast and punchy** (350vh) | `brief.speed` → `hero.heightVh`. |

## Batch 3: the feel, the stack, the cards and the optional demo

| Question | Options | Builds |
|---|---|---|
| **Motion for the rest of the page.** | **Matched to the hero (Recommended)**: the hero's traces, slab sweeps, hero-style headings and climbing light, everywhere. / **Bold**: matched at 1.5x amplitude. / **Calm**: whisper only. | `motion.tier` → `html[data-motion]`. For a still or CSS hero the recommendation is `calm`. |
| **Interactive demo (optional).** An interactive proof of what you do, from `role-proof.md`, for the user's `roleFamily`, only if a flagship supports it. | **None, the case studies carry it (Recommended)** / the demo on offer (say what it is and that some people find it too much for a portfolio) | `proof.kind`, `proof.project`. Learned the hard way: a backend event-pipeline demo was built, shown and dropped by the user as too much. |
| **Stack section.** How skills are shown. | **Interactive architecture map (Recommended)**: the role at the centre, a node per skill group, details on hover, project tags where the repos show them. / **Plain rows**: grouped text. (Capability cards, 3D and terminal styles are not built; see `design-direction.md`.) | `brief.stack` → `site.json` `sections.skills.style`. |
| **Project cards.** | **Plain card with a slim language bar (Recommended)** / Core-sample cylinders (hold to extract; only worth it when languages are varied) | `brief.cards` → `site.json` `cards.style`. |

## Batch 4: anything else (up to 4 questions)

| Question | Options | Builds |
|---|---|---|
| **Text placement.** | **Alternate sides (Recommended)** / Left / Right / Centre | `brief.textSide` → band `align`. |
| **References and avoid list.** | **No, you decide** / Yes: links or files (drop in the inbox) and anything to avoid | `brief.references`, `brief.avoid`. Every item in `avoid` is checked in the fresh-eyes pass. |
| **What are you looking for?** | Their words (internships, a first job, freelance) / nothing to say | `person.lookingFor`. Never invented. |
| **Résumé download.** | Publish a copy they are happy to make public / no | `resume.publish`, `resume.publicPath`. |

## Rules

- **Say what is built.** Today only the `descent` theme is ready. Anything else is `custom-scene` (new code) or `clip`. Do not promise a scene the templates cannot draw; say it will be new work and what it costs in time.
- **Reference sites and images** are inspiration, never copied. Describe what you took from each in the design package.
- **If the user answers "you decide" to everything**, record that, use the recommended defaults, and list them in the package so the choices are visible and changeable.
- **Look previews.** When the theme is `descent` and the colours are not fully fixed, capture the chosen look plus up to two alternates (`node scripts/look-preview.mjs`, zero credits) and show the frames at Approval A. For a first run this needs the build scaffold early (the orchestrator runs it during `creative`). Write `.portfolio/review/looks.json` with the variants: each is `{ id, label, tokens: { accent, accentAlt }, scene: { fog, haze, seed } }`.
- **Changing an answer later** is cheap: edit `intake.json`, rerun `creative` (copy, tokens, scene) and the affected build steps.
