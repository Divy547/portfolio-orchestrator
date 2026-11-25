# Copy Rules (the single source; `copy-gate.mjs` enforces them)

Every viewer-facing line is plain, specific, short and in the person's register. The rules below are enforced on `content/*.json` and on the visible text of every page in `out/`.

## Hard failures (zero allowed)

- **Em dashes** (U+2014). Use commas or periods.
- **Stock words:** leverage, seamless, empower, unlock, robust, actionable, data-driven, solutions.
- **AI tells:** testament, landscape, delve, elevate, tapestry, realm, "it's not just X, it's Y", "not only X but also Y", "many experts", "the future looks bright", "in today's fast-paced".
- **Developer-portfolio clichés:** passionate, ninja, rockstar, guru, wizard, cutting-edge, bleeding-edge, synergy, "hello world", "tech enthusiast", "problem solver", "love to code", "pixel-perfect".
- **Vague engineering adjectives without a number in the same sentence:** scalable, performant, high-performance, efficient, blazing, lightning-fast, enterprise-grade, world-class, best-in-class.
- **TODO** anywhere.

## Warnings (resolve or acknowledge)

- A number in a field that carries no `source` (for example a one-liner or summary). Either move the number into a sourced field or confirm it is verifiable from the repo.
- Sentences over 32 words.
- False ranges ("from X to Y" that is really a list).

## Deliberate brand devices

A designed triplet or a planned staccato line listed in the design package is craft, not a tell. Allow an exact phrase by adding it to `.portfolio/copy-allow.json` (`["Exact phrase", ...]`); the gate then skips matches inside that phrase. Never allowlist a phrase just to pass.

## Voice

- The hero introduces the person in their own confident first person. No pain-hook openers.
- Specific beats general: name the system, the constraint, the number.
- Trade-offs are strengths; say what a choice cost.
- One flick of scroll per caption line.
