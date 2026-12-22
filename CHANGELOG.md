# Changelog

## 2.0.0

- **New ready theme: the flip-dot wall** (`flip-dot`). A page-wide wall of discs that writes the name, acts out each project and draws the skills, figures, portrait and contact buttons. Dark and light mode, 12 project pictures, no 3D library.
- **Works in any coding agent:** Claude Code, Codex, Gemini CLI and others that read Agent Skills.
- `scaffold.mjs` installs a theme and never overwrites edited files. `--sample` adds a fictional person, to try a theme in a minute.
- Design references are part of the skills now: house rules, motion principles, signature moments with three small studies. No other skill is needed.
- `look-check.mjs`: screenshots at four widths, plus overflow, contrast and tap target checks.
- The validator knows the new theme: colour contrast in both modes, letters the wall can write, pictures that exist, figures repeated in words.
- Up to five flagship projects, an optional "why hire me" section and an optional resume button.
- Fixed: browser tests could test another site that was already running on the same port. `report.mjs` overwrote an edited `DEPLOY-HANDOFF.md`. Vercel could publish only the `public/` folder.
- CI builds and tests both themes on every change.

## 1.0.0

- First release: five skills, the STRATA theme, resumable runs, two approval gates, QA.
