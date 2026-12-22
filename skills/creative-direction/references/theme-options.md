# Theme options: two ready themes, plus ideas made for this person

The user picks the theme. They always see the two ready themes next to **the best idea from their own work**. This file is how to find that idea, how to make a ready theme theirs, and what a new one needs.

| Ready theme | What the visitor sees | Fits | Make it theirs with |
|---|---|---|---|
| **STRATA** (`descent`) | A camera falls through layers of rock and rests above a glowing core | Systems, infrastructure, full stack | layer names, palette, haze, three or four lines of copy |
| **Flip-dot wall** (`flip-dot`) | A wall of small discs writes their name, breaks it, repairs it, then acts out every project. Dark and light | Work with visible behaviour: retries, sync, checks, chat, tools. People with a handle or a short name | the word that breaks, a picture per project (best: one drawn just for them), palette, figures |

Both are finished and tested, with sample content to try (`scaffold.mjs --sample`). The wall's guide is `../../nextjs-cinematic-build/references/flip-dot-wall.md`.

## 1. Find the ideas (after intake batch 1, before batch 2)

Keep it short. You need two good sentences per idea, not a design. Write two ideas and offer the better one.

1. Read the résumé, the flagship READMEs and the main code folders. List what the systems really do: retries, a scheduler, a build that swaps in at once, a sensor being read each minute.
2. Turn each behaviour into a place, object or journey someone could picture without knowing the code.
3. Match the best ones to a signature moment in `signature-moments.md`. The rules for reference sites are in `../../portfolio-orchestrator/references/design-sources.md`.
4. Look at up to three references per idea, for scale, pacing or material.
5. Test each idea, and drop it if it fails any of these:
   - **Because:** you can finish "this belongs to them because…" with a fact from a repo or the résumé.
   - **Neighbour:** another developer with the same job title could not use it unchanged.
   - **Dull:** with the headline covered, you could still guess what the site is about.
   - **Buildable:** it can be drawn with code alone, inside the budgets, as one canvas.
6. Make the ideas differ in kind from each other and from the ready themes: not another tunnel, dot wall or dark particle field. At least one should work in a light or low-colour palette.

These are examples of the method, not a list to pick from:

| Real behaviour in the repo | Picture | Signature moment |
|---|---|---|
| Webhooks with retries and a dead-letter queue | A sorting office where parcels loop back and wait on a shelf | Isometric flyover |
| A service that checks endpoints every minute | A lighthouse sweeping a coast, lamps answering it | Living scene |
| A compiler or build tool | One finished object pulled apart into its stages | X-ray cursor or pull-back reveal |
| Maps, routes or deliveries | A paper map that folds open along the route | Pull-back reveal |

## 2. Offer them

In the Theme question of batch 2, in plain words: what the visitor sees, why it is theirs, and what it costs. The ready themes are quickest and tested. A new scene is new code, needs its own tuning, and may take extra rounds of review. Recommend the one that fits the person best, ready or new, and say why. If no idea passes the tests, offer the ready themes and a clip and say so.

Record the choice in `intake.json` as `brief.concept`: `name`, `idea`, `why`, `moment`, `scope` and `references` (contracts.md).

**Scope** is a real question for the user when they pick a new scene:

- `hero`: the scene is pinned in the opening, like STRATA. Less work, and the tests apply as they are.
- `page`: one fixed scene runs behind every section and each section is a stop. It connects the whole page and is the richest option. It is more work, and the text needs solid or shaded panels.

## 3. Design the chosen theme

`house-rules.md` and `motion-principles.md` apply to every theme.

- **Colours:** 6 to 8 tokens taken from the theme's own materials, with one accent that always means the same thing. When the user said "you choose", show three palettes that differ in kind at Approval A, and make one of them nearly colourless.
- **Type:** try the person's real name and headline in 4 or 5 font pairs, screenshot them, and pick by eye. Check every character their name and copy need.
- **Theme block:** write `theme` in `site.json`. A theme other than `descent` starts clean, with no contour lines, margin traces or depth readout. Add a `readout` only if the theme has real places to name.
- **Words:** in any theme but STRATA, no "depth", "strata", "core", "bedrock" or "all the way down" in what visitors read. The section id `core` stays (it is a contract id) but visitors never see it.
- **Motion plan,** one line each: an opening in the first 2 seconds, the living scene, one section where scrolling changes the scene, one thing to do with a visible result, and a designed ending. `calm` may drop the third and fourth.
- **Custom parts:** name at least one component this theme needs that no library has, and what it does. For `cards`, `bar` fits any theme; `core-sample` belongs to STRATA.
- **Still state:** describe the frame shown with reduced motion, no WebGL or a slow phone. It must look finished.

## 4. Show it before the full build

A new scene can't be judged from words. Build a rough version early (shape, light, camera path and final frame, without polish), capture two frames with `capture-hero.mjs`, and show them at Approval A. If the user doesn't like it, switch idea there, while it is still cheap. The ready themes remain the fallback.

## 5. Lessons from earlier runs

- Users change their mind about parts, not themes: one asked for new designs of the skills and contact sections three times and kept the theme. Show two or three working options for a part, on a page they can open, and let them mix.
- "It looks like pixels" meant the edges, not the idea. Sharper drawing fixed it.
- An element that does not come from the theme's own material (a photo, a cut-paper portrait) is noticed at once, even by someone who likes everything else.
- When something is approved, delete the options that lost, and what was built for them.

- Four caption bands failed the flick test in a page-wide scene; merging to three fixed it. Start with three.
- A user who said "you choose" for colours turned down the colourful pick and chose dark graphite.
- Moving scenes behind text needed calmer motion, darker panels and the subject framed beside the text, not behind it. Plan for that from the start.
- If two accents share a hue, tell states apart by brightness, dash pattern or rhythm.
