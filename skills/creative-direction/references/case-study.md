# Case Studies with Engineering Depth

A case study proves how the person thinks, not how the project looks. Two to three flagships get full case-study pages; every other project is a compact core-sample card with a one-liner and links.

## The five layers (the page structure)

| Layer | Must answer | Fields |
|---|---|---|
| Interface | What does it do, for whom, and what does using it look like? | `interface.summary`, `interface.audience`, real screenshot or recording (click to play) |
| Logic | How is it built and why this way? | `logic.architecture` (nodes with `layer` index, edges with labels), `logic.decisions[]` each with the decision, the alternatives really considered, why, and what it cost |
| Memory | What is the data model and how does state move? | `memory.dataModel`, `memory.stateFlow` |
| Metal | Where does it run, what limits it, and what broke? | `metal.infra`, `metal.performance`, `metal.hardestBug` (symptom, root cause, fix) |
| Core | What changed because it exists, and what would you do differently? | `core.outcomes[]` (claim, value, source, evidence), `core.retrospective` |

Plus 1 to 3 real code excerpts (`code[]`): a file path, a full commit SHA, a line range, the snippet, and one sentence on why this code matters. The page links each excerpt to the exact lines on GitHub and highlights it at build time.

## Drafting procedure

1. **Read before asking.** For each flagship repo: README, top-level layout, dependency manifests, the 30 most recent commits and any with "fix", "perf", "migrate", "refactor" in the message, CI config, and the files that look central. Draft every field you can support from the repo and tag it `source: "repo"`.
2. **Interview only for the gaps.** One batch per flagship, at most 4 questions, with ready answers to pick from where possible. Ask what code cannot show: the alternatives they rejected and why, the hardest bug in their own words, real numbers they measured (and how), who used it. Answers are tagged `source: "you-said"`.
3. **Numbers need provenance.** A number appears only if it is in the repo (`repo`), the user stated it (`you-said`), or a reproducible measurement exists (`measured`, with `evidence` naming how and when). No rounding up, no "about 10x" without a basis. Missing number: write the sentence without it.
4. **Choose excerpts that show judgement:** a tricky invariant, a performance-critical loop, an abstraction boundary, the fix for the hardest bug. Never boilerplate or config.
5. **Diagram honestly.** Nodes are real components or services; `layer` 0 is closest to the user. Five to nine nodes. No aspirational boxes.

## Writing rules

- First person, plain, specific. "I moved session state into Redis because two app servers kept disagreeing about logins" beats "Implemented a scalable caching layer".
- Every vague engineering adjective (scalable, performant, robust, efficient, high-performance, blazing fast, enterprise-grade) must sit next to a sourced number or be cut. The QA copy gate enforces this.
- A decision without an alternative is not a decision. A bug without a root cause is not a story.
- Trade-offs are strengths: say what the choice cost.
- Keep each layer to what a hiring engineer reads in under a minute; depth lives in the specifics, not the length.

## Compact cards (non-flagships)

`title`, `oneLiner`, `links`, and the strata from the snapshot. No invented role, impact or metric. `caseStudy: null`.
