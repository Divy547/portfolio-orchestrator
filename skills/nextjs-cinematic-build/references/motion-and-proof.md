# Whole-site motion and the role proof

## Motion tiers (`content/site.json` `motion.tier`, from the user's choice)

`layout.tsx` sets `<html data-motion="calm|matched|bold">`. `src/styles/motion.css` holds every rule; all of them sit under `html[data-motion]` and inside `@media (prefers-reduced-motion: no-preference)`, so reduced motion gets the finished page and `calm` gets nothing extra.

| Piece | Files | What it does |
|---|---|---|
| Margin traces | `components/TraceMargins.tsx`, `.trace-margins` | Circuit traces down both margins with travelling pulses (≥ 1200 px wide, only while on screen) |
| Slab rim | `.section::before` and `::after`, class `.in-view` | A lit line sweeps in at the top of each section and a spark rides it once |
| Headings and copy | `h2` and `[data-reveal] > p` rules | Blur-to-sharp and rise from depth, then a short stagger |
| Light in the samples | `.core-body::before`, `.core-sample.live` | Light climbs the cylinder; brighter while held |
| Portrait scan | `.portrait-frame::after` | One scan line when the portrait is pulled up |
| Timeline, CTA | `.timeline > li.in::before`, `.contact .cta` | Dots ring once; the call to action breathes |
| Contour layer | `.env-lines`, `--scroll-p` | Follows the page's scroll depth |

`MotionRuntime` adds `.in-view` to sections once, writes `--scroll-p` (0 to 1) in a rAF-throttled scroll listener only for `matched` and `bold`, and cleans up on unmount. `--m` is the amplitude: 1 matched, 1.5 bold. Add new moves inside the same media query, scoped to `html[data-motion]`, transform and opacity only.

This vocabulary is STRATA's. For another theme the margin traces are off, and the other rules are rewritten in that theme's language (`custom-scene.md`).

Budget: this is CSS and a few bytes of JS. Keep Lighthouse performance at 100; if `matched` costs frames on phones, turn off the margin traces first (they are already desktop-only), then the heading blur.

## The role proof (`site.json` `proof`)

`page.tsx` renders `<EventPipeline spec={site.proof} />` directly after the hero when `proof.kind` is `event-pipeline`, and `layout.tsx` links it from the nav using `proof.kicker`.

`EventPipeline.tsx` is an in-browser simulation of the project's delivery rules and nothing else:

- State per delivery: `PENDING`, `IN_FLIGHT`, `COMPLETED`, `FAILED`, `DEAD_LETTER`; counts update live.
- Controls: send an event, send the same idempotency key again (one event, no second outbox row), toggle the receiver up or down (also mid-backoff), replay dead letters (attempt headroom from `rules.replayExtraAttempts`), reset.
- Backoff is the real rule from the repo: a random delay in `[0, min(maxDelayMs, baseDelayMs * 2^(attempt-1)))`. The log prints the computed delay and ceiling; the actual wait is shortened (300 to 1500 ms, 80 ms under reduced motion).
- Every async step checks a generation counter and every timer is cleared on reset and unmount (StrictMode safe).
- No network, no server, no randomness outside the jitter. Do not add real API calls.

Other proof kinds (`request-trace`, `custom`) have no built-in component: write one under `src/components/`, give it a `proof` spec in the contract, and keep the same rules (rules from the repo, a visible simulation note, keyboard and screen-reader support, no-JS fallback, reduced-motion behaviour). Tell the user it is new work.

## Look previews

`node scripts/look-preview.mjs` captures 1 to 4 candidate looks (tokens and `hero.scene` overrides from `.portfolio/review/looks.json`) into `.portfolio/review/looks/<id>/` and restores `content/site.json` afterwards. It needs a valid `content/` and `data/github.snapshot.json` because it builds the whole site once per variant (about a minute each). Zero credits.
