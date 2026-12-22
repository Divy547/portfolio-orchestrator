# Contributing

Ideas, bug reports and new themes are welcome. For something large, open an issue first.

## Check a change

```bash
node --test skills/portfolio-orchestrator/tests/scripts.test.mjs    # seconds, no install

# try a theme with the sample person
mkdir /tmp/try && node skills/nextjs-cinematic-build/scripts/scaffold.mjs --root /tmp/try --theme flip-dot --sample
cd /tmp/try && npm install && npm run dev
```

CI runs the script tests, then builds both themes and runs the static and browser tests on them.

## What goes where

| Folder in `skills/` | Holds |
|---|---|
| `portfolio-orchestrator` | The run: state, approvals, contracts between the steps, validator |
| `creative-direction` | How themes, words and case studies are decided |
| `cinematic-assets` | Media |
| `nextjs-cinematic-build` | `templates/` (base and STRATA), `templates-wall/` (laid over it for the flip-dot wall), `examples/` (sample content) |
| `qa-readiness` | Tests and the report |

## House rules

- Scripts use Node 20 and nothing else. No dependencies.
- The skills must work in every agent: name a capability, not one product's tool. `skills/portfolio-orchestrator/references/agents.md` holds the differences.
- `SKILL.md` front matter: plain YAML, a description of at most 1024 characters. The tests check it.
- Simple words, short sentences.
- Sample content is about a fictional person. No real person's data, photo or resume in this repository.
- A new version changes the number in `.claude-plugin/plugin.json`, `.codex-plugin/plugin.json` and `gemini-extension.json` together, and adds a changelog entry.

## Adding a theme

It needs a design that comes from a kind of work, a finished still state without WebGL, keyboard and touch use, sample content, validator checks, and passing browser tests. Use `templates-wall/` as the model: only the files that differ from `templates/`.
