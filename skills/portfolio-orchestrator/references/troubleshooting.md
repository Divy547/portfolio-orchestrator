# Orchestration and setup troubleshooting

| Symptom | Cause | Fix |
|---|---|---|
| No Higgsfield tools found at preflight | Connector not added, or added but not loaded yet | Give the connect path from SKILL.md § Preflight. If tools are still missing after connecting, one full close-and-reopen of the app, then return to this chat and re-run preflight |
| Higgsfield tools present but calls fail with auth errors | Sign-in did not finish | User finishes the sign-in in the connectors panel; verify with the bound balance tool |
| `runstate.mjs next` exits 3 with `blockedBy` | Paid guard: no approval, stale approval, no cap, halted ledger, or unbound tools | Fix the named cause. If Higgsfield is absent or the user does not want to wait, `runstate.mjs provider procedural`: the paid steps are skipped and the site ships with the code-built hero at zero cost |
| `next` exits 5 | Nothing runnable: a failed or blocked step needs a decision | Read `status`. Retry a failed step with `invalidate <step>`, or skip/block it with a reason |
| `ledger.mjs intent` exits 4 "unresolved intent" | A previous paid call was interrupted | Resolve it with the table in `run-protocol.md` before anything else |
| `ledger.mjs settle` exits 3 HALTED | Actual charge exceeded the quote by more than 10% | Stop paid work. Show the user quote vs charge. Only on their explicit decision: `clear-halt --note "<their words>"` |
| `approval-a` became stale | The generation plan was edited after approval | Show the diff in plain words and ask for re-approval; then `set-cap` again |
| A step keeps coming back stale | Its outputs are rewritten by a later step (e.g. editing `content/site.json` during QA fixes) | Expected: edits to content invalidate downstream. Run `verify`, then continue; only stale steps rerun |
| The user says a setup step is done but the next check fails | "Done" was taken as verification | Always re-run the check yourself |
| Anything hangs twice in a row | The subsystem is down | Two-hang rule: stop calling it, name it, degrade or wait. A render job that reports progress is not a hang |
| `git commit` fails on checkpoint | No git identity configured | `git -c user.name="portfolio" -c user.email="portfolio@localhost" commit ...` for local checkpoints; never change the user's global git config |
| Higgsfield tools missing, or the user cannot use Higgsfield | Connector not added, region or plan limits | Not a blocker: `runstate.mjs provider procedural` (the default) needs no external tool |
| An external clip fails the watermark check | The tool added a visible mark on this plan | Reject it; never crop, blur or mask. `runstate.mjs provider procedural` and continue, or the user picks another source |
| `runstate.mjs next` shows a step as running after switching provider | The step was mid-flight | `provider` skips it automatically; if it is still shown, `runstate.mjs verify`. A paid step that was mid-flight still has an unresolved ledger intent: resolve it first (`ledger.mjs unresolved`) |
| `hero-capture` fails | No WebGL in the browser, build error, or missing content | Read its message; fix the cause or fall back to the css hero (`media.mjs manifest --hero-mode css`); do not block the run |
| The page on Vercel shows 404 or only the files of `public/` | The project was created with the framework preset "Other" | Keep the scaffolded `vercel.json` (`"framework": "nextjs"`) and deploy again. Other hosts: publish the `out/` folder |
| Phone Lighthouse is about 70 on this machine, with a high blocking time | No GPU, so the browser draws WebGL on the processor | `lighthouse.mjs` notices this, measures again without WebGL and turns the speed errors into a warning if the rest of the page is fast. Say so in the report, and measure the published site |
| The preview or a test shows another website | An older server still holds the port | Use a free port. `qa-browser.mjs` picks one by itself |
| `scaffold.mjs` exits 1 with `kept` | Those files were edited before | Compare them. `--force` replaces them and keeps each old copy as `.bak` |
| The build stops with "An error occurred in `next/font`" or "Failed to fetch ... from Google Fonts" | The fonts are downloaded during the build, and Google's answer was missing or unusual | Build again after a minute. If it keeps failing, check the network, or put the woff2 files in the project and load them with `next/font/local`. Visitors are never affected: the fonts are part of the finished site |
