# Contracts: the files the skills hand to each other

Every file below is JSON (except the design package) and is checked by `validate-contracts.mjs`. Field names are fixed: the Next.js templates and QA scripts read them directly. Example values are illustrative only.

| File | Written by | Read by |
|---|---|---|
| `.portfolio/preflight.json` | orchestrator | all |
| `.portfolio/intake.json` | orchestrator | creative-direction, cinematic-assets, build |
| `.portfolio/design-package.md` | creative-direction | user (Approval A), build |
| `content/site.json` | creative-direction | build (copy ships verbatim), QA |
| `content/projects.json` | creative-direction | build, QA |
| `.portfolio/generation-plan.json` | creative-direction | ledger, cinematic-assets |
| `data/github.snapshot.json` | build (`snapshot-github.mjs`) | build, QA |
| `.portfolio/asset-manifest.json` | cinematic-assets (`media.mjs manifest`) | build, QA |
| `.portfolio/qa/*.json`, `.portfolio/qa-report.md` | qa-readiness | orchestrator, user |

## `.portfolio/intake.json`

```json
{
  "version": 1,
  "person": { "name": "Full Name", "role": "Systems engineer", "roleFamily": "backend", "location": "City", "lookingFor": "backend internships" },
  "links": { "github": "username", "linkedin": "https://...", "email": "me@example.com", "website": null },
  "contact": { "method": "mailto", "formEndpoint": null },
  "resume": { "path": ".portfolio/inbox/resume.pdf", "publish": true, "publicPath": "/Name_Resume.pdf" },
  "portrait": { "path": ".portfolio/inbox/portrait.jpg", "status": "provided" },
  "flagships": ["owner/repo-a", "owner/repo-b"],
  "otherProjects": ["owner/repo-c"],
  "media": [{ "path": ".portfolio/inbox/a.png", "project": "owner/repo-a", "kind": "screenshot" }],
  "heroProvider": "procedural",
  "budget": { "posture": "procedural" },
  "brief": {
    "theme": "descent",
    "themeNote": "",
    "concept": null,
    "mood": "cinematic",
    "palette": { "source": "recommended", "colors": [], "note": "" },
    "speed": "medium",
    "textSide": "alternate",
    "cards": "bar",
    "stack": "map",
    "references": [],
    "avoid": []
  },
  "motion": { "tier": "matched" },
  "proof": { "kind": "event-pipeline", "project": "owner/repo-a" },
  "facts": [{ "text": "Led the migration of ...", "source": "resume" }]
}
```

- `person.lookingFor` (optional): what the person is looking for, in their words (for example `backend internships`). It appears in the hero settle line and the contact section, never invented, never with dates they did not give.
- `resume.publish`: when true the PDF is copied to `public/` at `publicPath` and linked from the contact actions and the footer. Ask first: a résumé often contains a phone number and old URLs; publish only a copy the person is happy to make public (they may say the phone number and both LinkedIn URLs are fine).
- `contact.method`: `mailto` | `form` | `links`. `form` requires `formEndpoint` (a form service URL the user created; static export has no backend).
- `portrait.status`: `provided` | `pending`. The portrait must be the user's own photo.
- `heroProvider`: `procedural` (default) | `file-drop` | `blender` | `higgsfield`. Matches `runstate.mjs provider`.
- `budget.posture`: `procedural` (default) | `tier1-mid` | `tier1-top` | `tier2` | `no-video`. The tier postures only apply with `heroProvider: higgsfield`.
- `facts[].source`: `resume` | `you-said`.
- `person.roleFamily`: `backend` | `frontend` | `fullstack` | `devops` | `data` | `ml` | `mobile` | `other`. Asked, never guessed from the role line; it decides which role proof is offered.
- `brief` is the look-and-feel batch (asked before `creative`; see `creative-direction/references/look-and-feel.md`). `theme`: `descent` (the strata scene, ready), `flip-dot` (the disc wall, ready), `custom-scene` (a new scene is written for the user, slower and riskier) or `clip` (a photoreal clip: needs `heroProvider` file-drop, blender or higgsfield). `mood`: `calm` | `cinematic` | `intense` (maps to scene fog and haze). `palette.source`: `brand` (the user's own colours, listed in `colors`), `recommended` or `custom`. `speed`: `slow` | `medium` | `fast` (maps to hero height 700, 500, 350 vh). `textSide`: `alternate` | `left` | `right` | `center`. `stack`: `map` (an interactive architecture map of the skill groups, the recommendation) | `rows` (plain grouped text) | `dial` (always and only with `flip-dot`); other stack styles are not built (see `design-direction.md`). `cards`: `bar` (a plain project card with a slim language bar; the recommendation, because most repos are 90 percent or more one language and a cylinder then reads as one flat block) | `core-sample` (the vertical language cylinder, hold to extract; best when a project's languages are varied). `references` are URLs or files in the inbox; `avoid` is the user's own do-not list.
- `brief.concept` (needed when `theme` is `custom-scene`): `{ "name": "Night watch", "idea": "one sentence on what the visitor sees", "why": "the fact from their work it comes from", "moment": "the signature moment", "scope": "hero" | "page", "references": [{ "url": "https://...", "took": "one relationship" }] }`. `scope` `page` runs one scene behind every section. List only references you really opened.
- `motion.tier`: `calm` (whisper-level, the old default) | `matched` (the hero's vocabulary across the whole page) | `bold` (matched at 1.5x amplitude). Asked, with `matched` recommended when the hero is animated.
- `proof.kind`: `event-pipeline` (built in: an in-browser simulation of the delivery rules of `proof.project`, a flagship repo) | `request-trace` | `custom` (built for the user's real project, same honesty rules) | `none`. Asked after `roleFamily`.

## `content/site.json` (all copy verbatim)

```json
{
  "version": 1,
  "meta": { "title": "Name, Role", "description": "One sentence.", "locale": "en" },
  "person": { "name": "Full Name", "role": "Systems engineer", "email": "me@example.com" },
  "theme": { "id": "descent" },
  "motion": { "tier": "matched" },
  "cards": { "style": "bar" },
  "proof": {
    "kind": "event-pipeline",
    "project": "repo-a",
    "kicker": "try it", "heading": "Send an event. Break the receiver.", "intro": "One or two plain sentences.",
    "stages": [{ "id": "api", "label": "API", "note": "..." }, { "id": "outbox", "label": "Outbox", "note": "..." }, { "id": "worker", "label": "Worker", "note": "..." }, { "id": "queue", "label": "Queue", "note": "..." }, { "id": "dispatcher", "label": "Dispatcher", "note": "..." }, { "id": "receiver", "label": "Receiver", "note": "..." }],
    "rules": { "baseDelayMs": 1000, "maxDelayMs": 300000, "maxAttempts": 5, "replayExtraAttempts": 3, "source": "repo" },
    "controls": { "send": "...", "duplicate": "...", "receiverUp": "...", "receiverDown": "...", "replay": "...", "reset": "..." },
    "states": { "events": "...", "outbox": "...", "pending": "...", "inFlight": "...", "completed": "...", "failed": "...", "deadLetter": "..." },
    "log": { "accepted": "{id} accepted ({key})", "duplicate": "...", "outbox": "...", "claimed": "...", "enqueued": "...", "posting": "... {n} of {max}", "delivered": "...", "failed": "...", "retry": "... {delay} of {ceiling}", "deadLetter": "...", "replay": "... {extra}", "receiverUp": "...", "receiverDown": "...", "idle": "..." },
    "disclaimer": "A simulation of the project's delivery rules, run in your browser. Waits are shortened. Nothing here is measured."
  },
  "tokens": { "canvas": "#10121B", "panel": "#181B28", "text": "#E6E4EE", "textSecondary": "#9A98AE", "line": "#2A2E40", "accent": "#9B8CFF", "accentAlt": "#E7C36A", "scrim": "5,6,12" },
  "fonts": {
    "display": { "family": "Bricolage Grotesque", "weights": [600, 800] },
    "body": { "family": "Hanken Grotesk", "weights": [400, 600] },
    "mono": { "family": "Martian Mono", "weights": [400] }
  },
  "hero": {
    "heightVh": 400,
    "scene": { "seed": 7, "plates": 16, "hazeAt": 0.5, "hazeWidth": 0.09, "decelFrom": 0.72 },
    "bands": [
      { "id": "b1", "range": [0, 0.22], "lines": ["Exact words."], "sub": null, "entrance": "rise", "align": "left", "ramp": null, "depthLabel": "interface" }
    ],
    "settle": { "headline": "I build all the way down.", "sub": "One line.", "cta": { "label": "See the work", "href": "#work" } },
    "static": { "headline": "...", "sub": "...", "cta": { "label": "See the work", "href": "#work" } }
  },
  "sections": {
    "core": { "kicker": "core", "heading": "...", "body": ["Paragraph."], "portraitAlt": "Photo of Full Name" },
    "work": { "kicker": "work", "heading": "...", "body": ["..."] },
    "experience": { "kicker": "experience", "heading": "...", "items": [{ "org": "", "role": "", "period": "", "points": [""], "source": "resume" }] },
    "skills": { "kicker": "stack", "heading": "What I work with", "style": "map", "hub": "Backend engineering", "note": "From my résumé. A project tag means that project's code shows it.", "source": "resume", "groups": [{ "name": "Databases and queues", "items": [{ "name": "PostgreSQL", "in": ["repo-a"] }, "MongoDB"] }] },
    "contact": { "kicker": "contact", "heading": "...", "body": ["..."], "cta": { "label": "Connect on LinkedIn", "href": "https://www.linkedin.com/in/username/" }, "address": "me@example.com", "actions": [{ "kind": "link", "label": "Email me", "href": "mailto:me@example.com" }, { "kind": "link", "label": "Write in Gmail", "href": "https://mail.google.com/mail/?view=cm&to=me@example.com" }, { "kind": "copy", "label": "Copy email address", "value": "me@example.com", "copiedLabel": "Copied" }, { "kind": "link", "label": "GitHub", "href": "https://github.com/username" }, { "kind": "link", "label": "Résumé (PDF)", "href": "/Name_Resume.pdf" }], "success": null }
  },
  "footer": { "line": "...", "links": [{ "label": "GitHub", "href": "https://github.com/username" }] }
}
```

- `theme` (optional; absent means `descent`). `id` is `descent`, `flip-dot` or a kebab-case name, and must agree with `brief.theme`. `descent` brings the contour backdrop, margin traces, depth readout and numbered case-study labels. Any other id starts without them. Optional: `scope` (`hero` | `page`), `backdrop` (`contours` | `none`), `traces` (boolean), and `readout` (`null`, or `{ "word": "stop", "stops": [{ "id": "work", "label": "workshop" }], "rail": null }`, where each `id` matches a section's `data-depth` or a band's `depthLabel`; labels that match no stop are ignored). The readout is viewer-facing copy.
- `kicker` is optional in every section. Leave it out unless it says something the heading does not. `proof.kicker` is still required, because it is the nav label.
- `entrance`: `rise` | `scatter` | `drift` | `punch` | `blur` | `depth` (implemented in the build template) or a new name the build adds CSS for.
- `hero.scene` (optional, every field has a default): tuning for the procedural scene. `seed` 0 to 1e6 (changes every layout choice, deterministically), `plates` 4 to 24 (strata slabs; the device tier trims it), `hazeAt` 0.1 to 0.9 (progress of the haze beat), `hazeWidth` 0.02 to 0.3, `decelFrom` 0.4 to 0.95 (where the descent begins to settle above the core), `fog` 0.5 to 1.6 (fog density multiplier; the brief's mood: calm about 1.25, cinematic 1, intense about 0.7) and `haze` 0.5 to 1.4 (haze beat strength). Colours come from `tokens`: `accent` is the violet traces, `accentAlt` the gold, `canvas` the fog and rock.
- `cards.style` must equal `brief.cards` (`bar` or `core-sample`; default `core-sample` when absent). It switches the project cards on the home page and the case-study header.
- `sections.skills` (optional): grouped skills taken from the résumé or the person's own words (`source` `resume` or `you-said`), no bars, no logos. `style` `map` (needs `hub`, the role at the centre; 3 to 8 groups) `rows`, or `dial` (flip-dot; 5 to 14 skills); it must equal `brief.stack` when the intake has one. An item is a string or `{ name, in: [flagship slugs] }`; `in` tags a project only when that repo's code shows the technology (read the repo, never guess), and every slug must be a flagship in `content/projects.json`. Rendered between work and experience.
- `sections.contact`: `cta` is the primary action (LinkedIn is the recommendation: it opens for everyone). `mailto:` does nothing for people without a mail client, so `actions` should always add a copy-the-address button and a webmail compose link, and `address` shows the email in plain text. External links open in a new tab with `rel=noopener noreferrer`; PDFs download.
- `motion.tier` must equal the intake's choice. It sets `html[data-motion]`; `calm` ships the quiet page, `matched` and `bold` add the hero's vocabulary everywhere (`motion.css`, trace margins, slab-rim sweeps, hero-style heading entrances, climbing light in the core samples).
- `proof` is required when the intake chose a proof other than `none`. For `event-pipeline`: the six `stages` ids in exactly the order `api, outbox, worker, queue, dispatcher, receiver`; `rules` read from the project's code (`source` `repo` or `you-said`, never invented); all `controls`, `states` and `log` strings (the log is viewer-facing copy: it runs through the copy gate; placeholders are `{id} {key} {n} {max} {delay} {ceiling} {extra}`); a `disclaimer` that says it is a simulation. `project` is the slug of a flagship in `content/projects.json`.
- `range` values are scroll progress 0 to 1, starting points validated by the flick test. Bands must not overlap.
- `tokens.scrim` is an `r,g,b` triplet used by every scrim.

### Extra fields of the `flip-dot` theme

A complete, valid example is `nextjs-cinematic-build/examples/flip-dot/content/site.json`; the meaning of each field is in `nextjs-cinematic-build/references/flip-dot-wall.md`.

| Field | Shape |
|---|---|
| `tokensLight` | required; the same keys as `tokens`, plus optional `shape` for large accent shapes |
| `wall` | `{ "word": "MAYA", "extra": "JS" }`; `extra` may be `null`. Without `wall` it is the first name |
| `resume` | `{ "label": "Download resume", "href": "/Name_Resume.pdf" }` or `null` |
| `sections.why` | optional: `{ heading, body, reasons: [{ figure, before?, heading, body, link? }], tools?: { heading, body, source, items: [{ name, text, link? }] } }`. The digits of `figure` must be in `body` |
| `sections.experience.items[].pic` | optional picture name |
| `sections.skills.groups[].items[].makes` | optional: projects that generate this technology for others |
| `pic` on a project in `content/projects.json` | the picture the wall performs for it |

## `content/projects.json`

```json
{
  "version": 1,
  "projects": [
    {
      "slug": "repo-a",
      "repo": "owner/repo-a",
      "title": "Repo A",
      "oneLiner": "What it is, plainly.",
      "flagship": true,
      "links": { "live": null, "repo": "https://github.com/owner/repo-a" },
      "media": [{ "id": "repo-a-shot-1", "alt": "Describe the screenshot", "kind": "image" }],
      "selfReportedStack": null,
      "caseStudy": {
        "interface": { "summary": "...", "audience": "..." },
        "logic": {
          "architecture": {
            "nodes": [{ "id": "api", "label": "HTTP API", "layer": 0 }],
            "edges": [{ "from": "api", "to": "db", "label": "SQL" }]
          },
          "decisions": [{ "decision": "...", "alternatives": ["..."], "why": "...", "cost": "...", "source": "you-said" }]
        },
        "memory": { "dataModel": "...", "stateFlow": "...", "source": "repo" },
        "metal": { "infra": "...", "performance": "...", "source": "you-said",
          "hardestBug": { "symptom": "...", "rootCause": "...", "fix": "...", "source": "you-said" } },
        "core": {
          "outcomes": [{ "claim": "p95 latency", "value": "41 ms", "source": "measured", "evidence": "benchmark script and date" }],
          "retrospective": "..."
        },
        "code": [{ "path": "src/lib.rs", "commit": "<40-char sha>", "lang": "rust", "startLine": 10, "endLine": 32, "snippet": "...", "why": "..." }]
      }
    }
  ]
}
```

- `caseStudy` is required for flagships, `null` for others.
- Allowed `source` values: `repo` (verifiable in the repository), `you-said` (the user stated it), `measured` (a reproducible measurement; `evidence` required), `resume`.
- `code[].commit` must be a full SHA; the page links to `https://github.com/<repo>/blob/<commit>/<path>#L<start>-L<end>`.
- `selfReportedStack` (`[{ "name": "Go" }]`) only for projects without a public repo; it renders hatched and labelled "self-reported".
- Any string containing `TODO` blocks QA.

## `.portfolio/generation-plan.json`

```json
{
  "version": 1,
  "tier": 1,
  "heroModeTarget": "procedural",
  "models": { "image": "<model id from catalog>", "video": "<model id from catalog>" },
  "assets": [
    { "id": "start-frame", "kind": "image", "step": "assets-frame", "model": "<id>",
      "params": { "aspect_ratio": "16:9", "resolution": "2k" },
      "prompt": "...", "quote": 2, "quoteSource": "cost-preview", "rerolls": 1 },
    { "id": "hero-video", "kind": "video", "step": "assets-video", "model": "<id>", "from": "start-frame",
      "params": { "duration": 6, "resolution": "1080p" },
      "prompt": "...", "quote": 12, "quoteSource": "cost-preview", "rerolls": 1 }
  ]
}
```

- `params` keys are written to match the bound tool's real schema, not this example.
- `quoteSource`: `cost-preview` | `catalog`.
- `heroModeTarget`: `procedural` | `video` | `still` | `css`. A `procedural` plan has `"assets": []` (validated) and a cap of 0. The example above shows the shape of a paid asset for the `higgsfield` provider.
- Chained segments are separate assets (`hero-seg-1`, `hero-seg-2`, ...), each `from` the previous.

## `data/github.snapshot.json`

```json
{
  "version": 1,
  "fetchedAt": "2026-11-10T12:00:00Z",
  "user": { "login": "username", "publicRepos": 31, "source": "https://api.github.com/users/username" },
  "repos": {
    "owner/repo-a": {
      "source": "https://api.github.com/repos/owner/repo-a",
      "htmlUrl": "https://github.com/owner/repo-a",
      "description": "...",
      "stars": 12, "forks": 3, "pushedAt": "...", "license": "MIT",
      "languagesSource": "https://api.github.com/repos/owner/repo-a/languages",
      "languages": { "TypeScript": 120345, "CSS": 3456 },
      "strata": [{ "name": "TypeScript", "bytes": 120345, "pct": 97.2 }, { "name": "CSS", "bytes": 3456, "pct": 2.8 }]
    }
  }
}
```

**The strata algorithm** (the build renders `strata`; QA recomputes it independently): total = sum of bytes. Languages under 2.0 percent of total merge into one `Other` entry (`members` lists them) if there is more than one such language; a single small language stays named. Sort by bytes descending, `Other` last. Percentages are rounded to one decimal with the largest-remainder method so they sum to exactly 100.0.

## `.portfolio/asset-manifest.json`

```json
{
  "version": 1,
  "heroMode": "video",
  "provenance": "file-drop",
  "hero": {
    "video": [
      { "src": "/media/hero/hero-1280.mp4", "width": 1280, "bytes": 3100000, "duration": 6.0 },
      { "src": "/media/hero/hero-1920.mp4", "width": 1920, "bytes": 5900000, "duration": 6.0 }
    ],
    "poster": { "base": "/media/hero/poster", "widths": [1280, 1920], "formats": ["avif", "webp", "jpg"], "width": 1920, "height": 1080 },
    "ending": { "base": "/media/hero/ending", "widths": [1280, 1920], "formats": ["avif", "webp", "jpg"], "width": 1920, "height": 1080 }
  },
  "portrait": { "status": "ready", "base": "/media/portrait/portrait", "widths": [640, 1200], "formats": ["avif", "webp", "jpg"], "width": 1200, "height": 1500, "ssimMin": 0.991 },
  "images": [{ "id": "repo-a-shot-1", "base": "/media/projects/repo-a-shot-1", "widths": [960, 1920], "formats": ["avif", "webp", "jpg"], "width": 1920, "height": 1200 }],
  "videos": [{ "id": "repo-a-demo", "src": "/media/projects/repo-a-demo.mp4", "poster": "/media/projects/repo-a-demo-poster.jpg", "bytes": 2400000 }],
  "files": { "public/media/hero/hero-1920.mp4": { "sha256": "...", "bytes": 5900000 } }
}
```

- Image files are named `<base>-<width>.<format>` under `public/`.
- `heroMode`: `procedural` | `video` | `still` | `css`. In `procedural` and `still` mode `hero.video` is empty (procedural: `poster` and `ending` are the frames captured from the scene, shown while the scene loads and as the static hero); in `css` mode `hero` is `null`.
- `provenance`: `procedural` | `file-drop` | `blender` | `higgsfield`. Where the hero came from; written by `media.mjs manifest`. A procedural hero always has provenance `procedural`.
- `portrait` is `{ "status": "pending" }` when the photo has not arrived, and `{ "status": "drawn" }` when the flip-dot wall draws it (`public/media/portrait/tone.webp`, `dark.webp` and `light.webp`).
