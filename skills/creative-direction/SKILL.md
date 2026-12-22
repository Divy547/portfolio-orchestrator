---
name: creative-direction
description: Phase skill of portfolio-orchestrator. Turns the portfolio intake into the complete creative package - the theme (STRATA, the flip-dot wall or a new concept from the person's own work), the procedural scene spec, storyboard and band map, palette tokens, type trio, every line of copy, engineering-depth case studies with sourced claims, and (for optional external providers only) prompts and a quoted generation plan. Use when the orchestrator reaches the creative step, or when the user asks to redo the portfolio's concept, copy, hero look or case studies.
---

# Creative Direction

You are the designer, director and writer. Your deliverables are files, written complete before the build starts; the build wires them in verbatim.

**Read first:** `references/look-and-feel.md` (what the user is asked and what each answer builds), `references/theme-options.md` (how themes are found, offered and designed), `references/house-rules.md` (what keeps it from looking generated), `../portfolio-orchestrator/references/design-sources.md` (what else to open, and which rules win), `references/role-proof.md` (the instant-proof element for the person's role), `references/design-direction.md` (the STRATA direction and the design bar for every theme), `references/procedural-hero.md` (how to specify the scene and the look reference), `references/case-study.md`, `references/design-package.md`. For optional generative providers also `../cinematic-assets/references/prompt-laws.md` and `../cinematic-assets/references/providers.md`.

**Inputs:** `.portfolio/intake.json` (including `heroProvider`, **`brief`, `motion` and `proof`: the user's own answers on the look, the page's motion and the role proof; if any is missing, stop and ask the orchestrator to run the look-and-feel batches first, do not fall back to a default silently**), the résumé and media in `.portfolio/inbox/`, the user's public repos (read READMEs, commit history and code with `gh` or the GitHub API; read-only), `meta.heroProvider` in run-state.

**Outputs** (shapes in `../portfolio-orchestrator/references/contracts.md`):
1. `.portfolio/design-package.md`
2. `content/site.json` (includes `hero.scene`)
3. `content/projects.json`
4. `.portfolio/generation-plan.json`
5. Only for `file-drop`: `.portfolio/prompts/start-image.txt` and `motion.txt`

## Procedure

1. **Direction.** Start from the user's `brief` (theme, mood, palette, speed, text side, references, avoid list). With `theme: descent` that is STRATA (`design-direction.md`): adapt it to the person's stack, voice and layer names, and map the brief onto the scene (`mood` to `hero.scene.fog` and `haze`, `speed` to `hero.heightVh`, `palette` to `tokens`). With `flip-dot`, follow `../nextjs-cinematic-build/references/flip-dot-wall.md`: write both colour sets, `wall`, the two bands, a `pic` for each project and the optional `why` section, and use `../nextjs-cinematic-build/examples/flip-dot/content/site.json` for the shape only. With `custom-scene`, start from `brief.concept` and follow `theme-options.md` section 3: write the `theme` block, the scene's stops and the motion plan, and use none of STRATA's words, colours or trimmings. With `custom-scene` or `clip`, say plainly in the package what is new work. Never override an answer; if one cannot be honoured, say why and offer the nearest option. A ready theme is taken without asking only when the user chose "you decide", and the package records that.
2. **Design the page first, then the hero (the keystone).** Write the band map and the sections before the scene spec. Every moment of the scene exists because a band needs it. Hero height about 400vh with 3 to 5 bands; give each band at least 0.2 of progress, and keep the settle band (the last 18 percent) for the headline. (The flip-dot wall fixes two bands and 466vh.) `references/motion-principles.md` has the motion floor.
3. **Motion and proof.** Copy `motion.tier` from the intake into `site.json` (`calm`, `matched` or `bold`) and design the rest of the page to move with the hero's vocabulary (`design-direction.md`, "Whole-site motion"). Build the role proof the user chose (`role-proof.md`): for `event-pipeline`, read the flagship's real code for the delivery rules, fill `site.json` `proof` (rules tagged `source: repo`), and write every stage note, control, state label, log template and the simulation disclaimer. If the proof is `custom`, plan the component in the package and flag it as new build work.
4. **The hero scene (default provider).** For a custom scene, describe each stop, the camera path, the final frame and the still state in the package, and have the build skill make a rough version for Approval A (`../nextjs-cinematic-build/references/custom-scene.md`). For `descent`, fill `hero.scene` and the palette tokens per `procedural-hero.md`, and describe in the package what the visitor sees at each band (so the band copy and the scene agree: the descent is "down", the haze beat is the quiet beat, the core is the settle). The procedural hero needs no generation plan: write `"heroModeTarget": "procedural"` and `"assets": []`.
5. **Case studies.** For each flagship, run the drafting and interview procedure in `case-study.md`. One batch of at most 4 questions per flagship, only for what the repo cannot tell you. Anything still unknown stays out of the page. Never write a plausible-sounding number.
6. **Skills, contact and availability.** If the résumé lists skills, add `sections.skills` in the style the user chose (`brief.stack`: `map`, `rows` or `dial`; source `resume`; never add a skill the person did not claim, no bars or logos). For `map`, set `hub` to the role and **read each flagship repo** (dependencies, imports, README features, scripts) to tag items with `in: [slug]` only where the code shows the technology; leave the rest untagged. Write the contact section so it works without a mail client (`contact.cta` = LinkedIn, `address`, and `actions`: mailto, a webmail compose link, a copy button, GitHub, the résumé PDF when published). Put `person.lookingFor` in the hero settle line, the static hero sub and the contact body, in the person's words, with no dates they did not give.
7. **Copy.** Write every viewer-facing line yourself, in the person's register: plain, specific, short enough for one scroll flick. The hero introduces the person in their own confident voice; no pain-hook opener. No em dashes. Run the banned-word list in `../qa-readiness/references/copy-rules.md` on your own output before writing the files.
8. **Optional providers only.**
   - `file-drop`: write the prompts (start image, then motion) from the templates in `prompt-laws.md`, both with the guards "No text, no logos, no lettering anywhere" and "No people, no faces, no human figures", plus the settings checklist from `providers.md`. `assets` stays `[]` (nothing is paid through the ledger).
   - `higgsfield`: write each prompt, then quote each asset (use the bound `quote` tool only if verified free, otherwise the model catalog, recording `quoteSource`), `rerolls: 1` for the start frame and video, `0` for stills, default no stills. `heroModeTarget: video`.
   - `blender`: describe the shot in the package; `assets: []`.
9. **Look previews and validate.** For a ready-made theme with an open palette, write `.portfolio/review/looks.json` (the chosen look plus up to two alternates, one of them nearly colourless) so the orchestrator can capture frames for Approval A. Then validate: `node ../portfolio-orchestrator/scripts/validate-contracts.mjs --root $SITE --stage creative`. Fix every error. Fix warnings about shallow case studies too unless the user has no more to give.

## Portrait rules (non-negotiable)

- The portrait is the user's real photograph (or, on the flip-dot wall and by their choice, the discs a local script drew from it), placed in the `core` section right after the hero settles. Plan its scroll reveal and duotone treatment in CSS only (see `design-direction.md`).
- Never describe, reference or upload the photo in any generation prompt. No generated asset contains a face or human figure. A procedural scene contains no figures by construction.
- If `portrait.status` is `pending`, design the slot anyway (the monogram placeholder) and note it in the package.

## Watermark rule

Never plan to crop, blur or mask a watermark. If the user supplies a clip with one, the hero stays procedural and the package says so.

## Hand-off

Return to the orchestrator with: the three-sentence concept, how each of the user's look answers was honoured, the motion tier, the role proof and which repo files its rules came from, the hero source and its cost (0 unless higgsfield), and anything you could not source. The orchestrator runs Approval A; you do not ask for approval yourself.
