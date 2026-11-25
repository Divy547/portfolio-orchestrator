# portfolio-orchestrator

A Claude Code skill set that builds a **complete, production-ready developer portfolio** in one resumable run:
a Next.js static site with a procedural WebGL hero that moves as you scroll, your real portrait, numbers pulled
from your actual GitHub, deep case studies of your flagship projects, and a full QA pass at the end.

By default it costs **nothing**: no image or video generation and no accounts. It also **never deploys**. You get a
verified `out/` folder and a `DEPLOY-HANDOFF.md` that tells you how to put it online yourself.

## What's inside

Five skills that work together. You only ever call the first one.

| Skill | What it does |
|---|---|
| `portfolio-orchestrator` | Runs the pipeline: state on disk, two approval gates, the credit ledger. You can resume it at any time. |
| `creative-direction` | Concept, palette, type, every line of copy, and case studies where every claim has a source |
| `cinematic-assets` | Hero frames, portrait, project screenshots and recordings, processed with ffmpeg |
| `nextjs-cinematic-build` | Next.js 15 App Router static export, Three.js / React Three Fiber hero, motion system |
| `qa-readiness` | Typecheck, lint, copy gate, data checks, performance budgets, Playwright, axe, Lighthouse, report |

## How a run goes

1. **Preflight.** Checks Node, npm, git, ffmpeg and your project path. It installs nothing without asking.
2. **Intake.** Four short batches of questions you answer by clicking: your role, projects, look, motion and contact.
   You drop your résumé, a portrait and project screenshots into `.portfolio/inbox/`.
3. **Creative package.** Then **Approval A**: you see the concept, look previews and the cost (0 by default).
4. **Build.** Scaffold, GitHub snapshot, hero capture, media processing, wiring.
5. **QA.** Static checks and browser tests must all pass.
6. **Approval B.** You preview the site at a localhost link and ask for changes in plain words.
7. **Handoff.** `DEPLOY-HANDOFF.md` and a QA report.

Every step is checkpointed in `<your-site>/.portfolio/` with a local git commit (never pushed), so a new session
picks up where the last one stopped.

## Hero options

| Provider | What it is | Cost |
|---|---|---|
| `procedural` (default) | WebGL scene in code, with static fallback frames captured from it | 0 |
| `file-drop` | A clip you make yourself in another tool (for example Google Flow) and drop in | your own plan |
| `blender` | A Blender render you supply | 0 |
| `higgsfield` | Generation through the Higgsfield connector, under a hard credit cap and ledger | credits |

Watermarked clips are rejected, never cropped or blurred. Your portrait is never sent to any generator.

## Requirements

- Claude Code
- Node 20+, npm, git
- ffmpeg and ffprobe
- Chrome or Playwright Chromium (used to capture the hero and run browser QA; no GPU needed)

## Install

**Option A: plugin (recommended)**
```
/plugin marketplace add Divy547/portfolio-orchestrator
/plugin install portfolio-orchestrator@portfolio-orchestrator
```

**Option B: copy the skills**
```bash
git clone https://github.com/Divy547/portfolio-orchestrator
cp -r portfolio-orchestrator/skills/* ~/.claude/skills/
```
Copy all five folders. The skills point to each other with relative paths.

Start a new Claude Code session afterwards.

## Use

```
/portfolio-orchestrator
```
Once installed as a plugin, the command may be namespaced: `/portfolio-orchestrator:portfolio-orchestrator`.
You can also just ask: *"build my portfolio website"*, *"resume my portfolio"* or *"what's the status of my portfolio?"*.

In plain words, you can also say: "dry run", "from <step>", "only <step>", "strict gates".

## Rules it keeps

- **No invented facts.** Every number on the site comes from your GitHub snapshot, your own words or a measurement.
  Claims without a source fail QA.
- **No surprise spending.** A paid call goes through the ledger and the cap you approved. Paid calls are never retried blindly.
- **Your choices are not silently replaced.** Every default it takes is listed in the design package.
- **It never deploys.**

## Development

The orchestrator scripts have zero dependencies and come with tests:
```bash
node --test skills/portfolio-orchestrator/tests/scripts.test.mjs
```

## License

MIT
