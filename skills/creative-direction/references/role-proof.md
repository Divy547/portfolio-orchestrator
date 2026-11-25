# Role proof: show the work, not the label

**Optional, and not the default.** Recommend "none": a portfolio's case studies already carry the proof, and an interactive demo can feel like too much (people often drop it once they see it next to strong case studies). Offer it only when a flagship clearly supports it, say what it is, and let the user opt in.

A viewer should know what this person does within seconds, from something that *is* the work, not from a big line of text. The proof depends on the person's role family (asked, never guessed). It must be built from their **real project**, and it must be honest: no invented numbers, no fake terminals, a visible "this is a simulation" note whenever it simulates.

## The menu (offer only what the user's flagships can support)

| roleFamily | Proof | Status | Built from |
|---|---|---|---|
| backend | **event-pipeline**: send an event through API, outbox, worker, queue, dispatcher and receiver; break the receiver and watch retries with backoff and jitter, then the dead-letter queue, then replay; send the same idempotency key twice and see one event | **Built in** (`EventPipeline.tsx`) | A flagship with an outbox or queue, retries, a dead-letter state or idempotency keys (for example a webhook relay or job runner). Rules come from its code. |
| backend | **request-trace**: one request drawn as a trace waterfall through the real services (gateway, auth, service, cache, database) | Custom build | A flagship whose layers are real; spans are labelled, durations are shown only if measured, otherwise omitted |
| frontend | **component playground**: the user's real component, rendered live with its real props | Custom build | A flagship with a published component or design system |
| devops | **pipeline run**: the real CI or deploy stages stepping through, with the real failure modes | Custom build | The repo's actual workflow file |
| data / ml | **live notebook or model demo** running in the browser on real sample data | Custom build | A flagship with a model or dataset that fits in the browser |
| mobile | **device frame** running the real flow as a recorded or interactive screen | Custom build | Real screen recordings |
| any | **none**: just the case studies | Built in | n/a |

"Custom build" means the build skill writes a new component for this user's project, following the rules below. Tell the user it is new work.

## Honesty rules (QA checks these)

1. **Rules come from the code.** Every constant (delays, attempts, limits) is read from the repo and tagged `source: repo` (or `you-said`). Read the real implementation, down to the details: if the project's backoff is *full jitter* (a random delay between 0 and the exponential ceiling), the simulation uses exactly that, not a fixed delay.
2. **A simulation says so.** `disclaimer` states it is a simulation run in the browser and that nothing is measured. The validator requires the word "simulation".
3. **No server, no network, no tracking.** It runs on the static page. Never call the user's real API from the page.
4. **Keyboard and screen readers work**: real buttons, a polite live log, counts in a description list. Reduced motion: no pulses, shorter waits, same state changes.
5. **It works without JS as a readable static diagram** (stages and notes render in the server HTML).
6. **The copy gate applies**: every viewer-facing string, including log lines, is in `content/site.json`.
7. **One proof, placed right after the hero**, so it is the first thing after the descent. Link it from the nav with the proof's own kicker.

## Writing the event-pipeline spec

1. Read the flagship repo for: the outbox claim, the idempotency rule, the retry rules (base delay, cap, maximum attempts, jitter) and the replay rules (attempt headroom). Note file and line for each.
2. Fill `proof.rules` with those constants (`source: "repo"`).
3. Write the six stage notes in plain words from the real code (for example the worker note names `FOR UPDATE SKIP LOCKED` only if the repo does).
4. Write the log templates in the person's voice, short, with the placeholders `{id} {key} {n} {max} {delay} {ceiling} {extra}`.
5. Write the disclaimer. Example: "A simulation of <project>'s delivery rules, run in your browser. Waits are shortened and nothing here is measured."
6. Mention the proof in the design package: what it simulates, which files the rules came from, what it deliberately leaves out.
