# Run Protocol: state, money, resume

## Providers decide whether anything is paid

`runstate.mjs provider <name>` (stored in `meta.heroProvider`, default `procedural`) decides which hero steps run:

| Provider | Skipped steps | Paid steps | Notes |
|---|---|---|---|
| `procedural` | `assets-frame`, `assets-video`, `assets-stills` | none | `hero-capture` renders the static-hero frames from the scene. Cap is 0. |
| `file-drop` | `assets-stills`, `hero-capture` | none | `assets-frame` and `assets-video` wait for files the user drops in `.portfolio/inbox/` |
| `blender` | `assets-frame`, `assets-stills`, `hero-capture` | none | `assets-video` takes a Blender mp4 or frame sequence |
| `higgsfield` | `hero-capture` | `assets-frame`, `assets-video`, `assets-stills` | Everything below (tool roles, ledger, cap, resume rules) applies |

Skipped steps carry the reason `provider <name>`; switching provider restores exactly those and nothing else. The ledger, cap and tool-role sections below apply only under `higgsfield`; the guards are unchanged and still enforced there.

## Run-state (`.portfolio/run-state.json`, managed only by `runstate.mjs`)

Each step has a status: `pending`, `running`, `done`, `skipped`, `blocked`, `failed`, `stale`.

- **Done means proven.** `done` requires every declared output to exist. The script stores a sha256 of each output and a hash of the step's inputs (the outputs of its dependencies).
- **Staleness cascades.** `verify` re-hashes. If a done step's outputs changed or vanished, or its inputs changed, it becomes `stale` and so does everything downstream. Stale steps rerun; nothing else does.
- **Hard vs soft dependencies.** A hard dependency must be `done`. A soft dependency must merely be settled (`done`, `skipped` or `blocked`). Example: `build-wire` depends softly on `assets-portrait`, so a pending portrait never stops the build.
- **Paid steps** (`assets-frame`, `assets-video`, `assets-stills`) refuse to start unless `approval-a` is done and not stale, a cap is set, and Higgsfield roles are bound.
- **Provider skips are sticky.** `invalidate` never resets a step the current provider skips, and `verify` and `next` re-skip any that an older run-state left pending. Switching provider skips the new provider's unused steps whatever their status (a failed clip step cannot strand the run after falling back to `procedural`); a step that had progress keeps it and gets it back if the user switches back, so a paid result is never paid for twice. Done steps downstream of anything the switch changed become `stale`.
- **Crash recovery.** A step left `running` after a crash is rerun from the top (every unpaid step is idempotent). A paid step left `running` is resolved through the ledger first.
- **Writes are atomic.** Scripts write to a temp file and rename. When you write contract files yourself, write the whole file in one Write call.

## Git checkpoints

`runstate.mjs init` creates `.gitignore` entries for `.portfolio/inbox/`, `.portfolio/raw/`, `.portfolio/review/`, `node_modules/`, `.next/`, `out/`. After each `done`, commit locally: `git add -A && git commit -m "portfolio: <step>"`. Never push, never add a remote. Rollback = `git checkout <sha> -- <paths>` then `runstate.mjs verify`.

## Tool roles (bind at preflight, store in `meta.higgsfield`)

```json
{
  "connected": true,
  "verifiedAt": "<ISO time>",
  "balanceAtPreflight": 0,
  "tools": {
    "balance": "<tool name returning credit balance>",
    "models": "<tool name listing image/video models and prices, or null>",
    "quote": { "tool": "<name>", "how": "<e.g. param get_cost=true, verified from schema text>" },
    "generate_image": "<name>",
    "generate_video": "<name>",
    "job_status": "<name to fetch a job by id, or null>",
    "job_history": "<name to list recent jobs, or null>",
    "upload": "<name returning an upload URL, or null>",
    "upload_confirm": "<name confirming an upload, or null>"
  }
}
```

`quote` may be `null` (see the free-quote rule in SKILL.md § Preflight). `job_status` null means a crash mid-render can only be resolved by checking the balance and asking the user.

## The credit ledger (`.portfolio/credits.ledger.jsonl`, append-only, managed only by `ledger.mjs`)

Lifecycle of every paid call, no exceptions:

1. **Quote** (free): record the price in the plan asset's `quote` and `quoteSource` (`cost-preview` or `catalog`). Done during `creative`.
2. **Cap** (Approval A): `ledger.mjs set-cap` sums the plan's quotes plus one re-roll reserve per `rerollable` asset, stores it with the plan hash.
3. **Intent** (before each call): `ledger.mjs intent --asset <id> --balance <current balance> [--prompt-file <override>]`. It refuses (exit 3) if spent + reserved + quote would exceed the cap or the balance is below the quote; refuses (exit 4) if this asset already has an unresolved intent or has used its allowed attempts. On success it prints an intent id. Read the current balance with the bound balance tool right before.
4. **Submitted**: immediately after the generation tool returns a job id, `ledger.mjs submitted --intent <id> --job <jobId>`. Do this before polling or downloading anything.
5. **Settle**: after the result is downloaded and hashed (or the job failed), read the balance and `ledger.mjs settle --intent <id> --balance-after <n> --status ok|failed|flagged [--file <path>]`. Charge = balance at intent minus balance after. If the charge exceeds the quote by more than 10 percent, the script records a HALT and exits 3: stop all paid work and tell the user the numbers.

Rules:
- **Timeouts are "unknown", not "failed".** Never resubmit after a timeout. Resolve as below.
- **Download results immediately** into `.portfolio/raw/` and settle with `--file` so the hash is recorded. Result URLs may expire.
- **Flagged jobs** (safety filter) are usually not charged; settle reads the real balance, so the ledger stays true either way.
- **Re-roll prompts** go in `--prompt-file` (written to `.portfolio/review/`), not into the plan, so the approval stays valid. The ledger hashes the actual prompt used.

## Resume rules for unresolved intents

`ledger.mjs unresolved` lists intents with no settle. For each:

| State | Action |
|---|---|
| Has job id, `job_status` bound | Fetch the job. Finished: download, settle `ok`. Failed: settle `failed`. Still running: wait for it. |
| Has job id, no `job_status` | Compare the balance to the intent's balance. Ask the user (one click) whether to treat it as charged; settle accordingly. Never resubmit silently. |
| No job id (crash between submit and record) | If `job_history` is bound, look for a job matching the asset's prompt created after the intent time; adopt it. Otherwise compare balances: a drop of about the quote means it was submitted; ask the user with the numbers. If the balance did not move, settle with `--status failed --never-submitted` (refused if a job id was recorded or the balance moved; it does not use up an attempt) and continue. |

## Re-roll policy

- Maximum attempts per asset = 1 + `rerolls` in the plan (default 1 re-roll for rerollable assets, 0 otherwise).
- An automatic re-roll is allowed only when a hard check fails: trademark or logo, a face or human figure, broken anatomy, no-text violation, or an ending that will not rest even after a tail trim. Try the trim first.
- Taste-based re-rolls are the user's call and need a new intent within the cap; beyond the cap they need a new Approval A.
- Three failed attempts on one concept across runs means a concept problem: go back to `creative`, not to the prompt.

## Degraded modes (the site always ships)

| Situation | Hero mode | What happens |
|---|---|---|
| Default (procedural provider) | `procedural` | Live WebGL scene scrubbed by scroll at a tier suited to the device; static hero (captured frames) for reduced motion, no WebGL, Save-Data, a lost context or a device too slow at the lowest tier |
| External video passed (file-drop, blender, higgsfield) | `video` | Scroll-scrubbed hero, static hero on gated devices |
| Video skipped, blocked, or out of budget; start frame exists | `still` | Start frame as a designed still hero with the same captions |
| Capture failed or nothing rendered | `css` | Code-drawn strata hero (SVG contour layers), same captions |
| An external clip fails inspection (visible watermark, wrong first frame, under 1080p) | back to `procedural` | `runstate.mjs provider procedural`; never crop, blur or mask a watermark |

`assets-process` writes the mode into the asset manifest; `build-wire` reads it. Adding an external video later = `runstate.mjs provider file-drop` (or blender, higgsfield), then run again; only downstream steps rerun.

## Dry run

Run through `approval-a` with quotes only, then stop and report the plan and total. No intent is ever created in a dry run. Under `procedural` the total is 0 and the plan lists no assets.
