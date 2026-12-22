# Self-test checklist (what each automated check proves, and what only eyes can)

Run adversarially: prove it, never assume it. The user's last check is theirs, but they should never be the one to find your bugs.

| # | Item | Proven by |
|---|---|---|
| 1 | Desktop and phone sizes render (1280x800, 1440x900, 375x812, 375x667) | `pages render cleanly at every size` |
| 2 | Every button and link works; the contact path tells the truth about where a message goes | manual click-through + `case studies are complete` |
| 3 | Scrub at top, middle, bottom, then fast; smooth in Chrome | procedural: `the scene draws, fills the stage and follows scroll` (the picture changes with scroll and is neither black nor blown out); video: `desktop scrub streams once and follows scroll`; both: your own fast scrub in a headed browser with a real GPU |
| 4 | Flick test: 120/240/360px steps, every beat readable for 5+ normal flicks (the final settle band never fades out, so 3+), none skippable | `flick test` |
| 5 | Worst-frame legibility at 3.5:1 or better under every band | `legibility: worst pixel under every band` |
| 6 | Every entrance actually plays (cascade order can silently kill one) | manual: scroll each section in a headed browser and watch; reduced-motion test proves final states |
| 7 | Nothing scrolls sideways | `pages render cleanly at every size` |
| 8 | Reduced motion on, and flipped live both directions (the WebGL scene is torn down); no-WebGL falls back to the static hero; a phone runs the live scene at the low tier with no video request; video heroes: gated devices never download scrub media | `reduced motion: live flip`, `procedural: no WebGL falls back`, `procedural: a phone runs the live scene`, `video: gated device` |
| 9 | Complete without the video | `video blocked: the page still works` |
| 10 | Zero console errors | `pages render cleanly at every size` |
| 11 | Letter tails (g, y, p) intact in clipped text at 100 percent zoom | manual screenshot check |
| 12 | When `cards.style` is `core-sample`: the one interaction works as designed (hold, early release eases back, completion reveals). With `bar` cards there is no interaction and the test skips | `extract the core` |
| 13 | Accessibility: zero axe violations, skip link first, visible focus | `accessibility`, `keyboard entry and focus` |
| 14 | Data integrity: strata recomputed and matched to the DOM; claims sourced; code pinned | `verify-data.mjs` |
| 15 | Portrait untouched (SSIM 0.98+) and metadata stripped | `media.mjs portrait` report + `verify-data.mjs` |
| 16 | Copy gate | `copy-gate.mjs` |
| 17 | Budgets and Lighthouse | `check-budgets.mjs`, `lighthouse.mjs` |
| 18 | Production readiness: gates in sync, no pipeline files or secrets in `out/`, SEO files, metadata | `static-checks.mjs` |
| 19 | The page carries the user's chosen motion tier and its vocabulary (margin traces, slab-rim sweeps, `--scroll-p`); reduced motion stops every decorative loop and shows the finished page | `motion tier: ...` (two tests; skipped for `calm`) |
| 20 | The role proof works: renders without JS, send, duplicate key (one event), break the receiver, dead-letter, replay, reset; live log is polite; rules sourced and the page says it is a simulation | `role proof: ...` (three tests) and `validate-contracts.mjs --stage creative` |
| 21 | The user's look answers were honoured (theme, mood, palette, speed, text side) and nothing on their avoid list appears | manual: compare the page against `intake.json` `brief` and the design package section 0 |
| 23 | The stack map (when `skills.style` is `map`): one node per group, hovering or focusing a node changes the panel, every project tag links to a real case study, the no-JS list exists | `stack map` tests |
| 22 | Contact works without a mail client: a primary link that opens everywhere, the address in plain text, a copy button that confirms, a webmail link; the published résumé link downloads a real PDF; a skills section exists when the résumé lists skills | `contact: ...` and `resume link` tests |

| 24 | No other theme's words, colours or trimmings on a custom theme (no "depth 02 / logic", contour lines or violet accents left over from STRATA) | `motion tier` test (margin traces) + manual read of every page |
| 25 | The design review below was run, and each finding was fixed or explained | `look-check.mjs` and your own eyes |
| 26 | Flip-dot wall: every project and skill is a real button and the marks change with the project; the light theme switches, is remembered and is accessible | `skills dial`, `themes: the light theme` |
| 27 | On a laptop (1280x720 and 1440x900) no section that should fit one screen is cut off | manual screenshots |

## The design review (before the fresh-eyes pass)

Tests prove that it works, not that it is good.

1. **Look at it.** With `npx serve out` running, from the site folder: `node <this skill>/scripts/look-check.mjs http://localhost:3000`, then the same for one case study (`--dark` for a dark system setting). It takes screenshots at four widths and reports sideways scroll, console errors, small targets, low contrast and hidden text. Open every screenshot, and take your own in the middle of the hero, on desktop and phone.
2. **Dull test.** Put the section screenshots side by side. Do they look like one world? With the headline covered, can you tell whose site this is? Is there something worth seeing in most of them?
3. **Neighbour test.** Could another developer with the same title use this page by changing the name? If so, the idea is too general. Fix the idea, not the colours.
4. **Motion.** Press everything twice, quickly, and reverse it halfway. Nothing jumps or queues.
5. **Generic patterns.** Read `../../creative-direction/references/house-rules.md` and `../../creative-direction/references/open/unslop/signs.md` next to the page and name every rule it breaks (the house rules win). Fix each one, or write down why the design package wants it.
6. **Interface review.** Hover, focus and press every control: does each label stay readable? Long names, a missing link, an empty section: does the layout hold? Buttons say what happens, errors say how to fix it, everything works by keyboard, and sentence case throughout.

This is a review, not a gate. It never overrides the user's choices, the contracts or the budgets, and never adds a dependency.

## The fresh-eyes pass (last, and different from auditing)

Put the checklist down and look at the page as a recruiter or engineering lead with zero context. Does every element have its place, or does anything float unexplained? Is any parallel element unequal (a project without media while its siblings have it, a case study thinner than the others)? Does the page read as made for this one person, or does any stretch read as filler? Would a senior engineer reading a case study learn how this person thinks? Also ask: does the rest of the page feel like the same world as the hero (when the tier is `matched` or `bold`), and does the role proof tell a stranger what this person does within five seconds? Fix what the fresh eye catches before the user sees it.

If the environment can field an independent reviewer (a subagent with fresh context), aim it at the built site and the case studies too: the checklist proves what you thought to check; a fresh reviewer finds what you did not.
