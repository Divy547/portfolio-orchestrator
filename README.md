# Portfolio Orchestrator

**A skill for your coding agent that builds a developer portfolio people remember.** It interviews you, designs a site around your own work, builds it, tests it and hands you the finished files.

Works in **Claude Code, Codex, Gemini CLI, Cursor** and other agents that read [Agent Skills](https://agentskills.io). Free by default: no paid image or video tools, no accounts.

If you like it, please **star the repo**. It helps other people find it.

## Three sites made with it

One skill, one person, three very different results. Open them and scroll.

| [**1. STRATA**](https://portfolio-five-livid-57.vercel.app) | [**2. The path of a request**](https://divy547-v2.vercel.app) | [**3. The flip-dot wall**](https://divy547.vercel.app) |
|---|---|---|
| [![A glowing shaft of rock layers with the headline I'm Divy, I build backends](docs/example-1.webp)](https://portfolio-five-livid-57.vercel.app) | [![A glowing request on its way through a ring in a dark network of thin lines](docs/example-2.webp)](https://divy547-v2.vercel.app) | [![A wall of small discs that spells DIVY beside the headline I build backends that recover](docs/example-3.webp)](https://divy547.vercel.app) |
| You fall through layers of rock to a glowing core. | You follow one request through a whole system. | A wall of discs writes the name, breaks it, repairs it and acts out every project. |
| Ready theme: `descent` | A scene made only for this site | Ready theme: `flip-dot` |
| [Open the site](https://portfolio-five-livid-57.vercel.app) | [Open the site](https://divy547-v2.vercel.app) | [Open the site](https://divy547.vercel.app) · [Code](https://github.com/Divy547/portfolio-v3) |

Please use them as references, not as templates to copy. The skill will look for the idea that fits *you*.

## Read this first: no good site is built with one prompt

**No portfolio worth showing comes out of a single prompt. Not with this skill, and not with any other tool.**

The first version is a strong start. What makes it yours is what you do next:

- **Change things.** "The skills section is boring, show me three other ideas." "Make it calmer."
- **Add something you love.** A number, a joke, a hobby, a detail only your friends will get.
- **Give directions.** Say what feels off, even if you can't say why. "The photo doesn't fit the rest" is a great note.
- **Throw things out.** If a section doesn't earn its place, remove it.
- **Look at it on your phone**, then go another round.

The third site above took about fifteen rounds of changes after its first version. The portrait was redone twice, and the skills section had five designs before one was picked. That is why it looks the way it does.

## Install

You need Node 20 or newer, npm, git, ffmpeg, and Chrome or Playwright's Chromium.

**Any agent** (Claude Code, Codex, Gemini CLI, Cursor and more):

```bash
npx skills add Divy547/portfolio-orchestrator --skill '*' -g
```

**Claude Code**, as a plugin:

```
/plugin marketplace add Divy547/portfolio-orchestrator
/plugin install portfolio-orchestrator@portfolio-orchestrator
```

**Codex**, as a plugin:

```bash
codex plugin marketplace add Divy547/portfolio-orchestrator
codex plugin add portfolio-orchestrator@portfolio-orchestrator
```

**Gemini CLI**, as an extension:

```bash
gemini extensions install https://github.com/Divy547/portfolio-orchestrator
```

**By hand:** clone the repo and copy all five folders from `skills/` to your agent's skills folder, for example `~/.claude/skills/` or `~/.agents/skills/`. They work as a set, so keep them together.

Then start a new session. **Nothing else is needed:** the design references are inside.

## Use it

Make an empty folder, open your agent there and say:

> Build my portfolio website

In Claude Code you can also type `/portfolio-orchestrator`. Later, say "resume my portfolio", "what's the status of my portfolio?" or simply what you want changed.

Have these ready: your resume, a photo (or skip it), your GitHub username, and screenshots of your projects if you have some.

## What happens

1. **Questions.** Four short rounds: your work, the look, the motion, how people reach you.
2. **Design.** Concept, colours, type and every line of text. You see it before anything is built. **You approve it.**
3. **Build.** A Next.js site with a live scene, real numbers from your GitHub, and a case study for each main project.
4. **Tests.** Real browser tests on desktop and phone, accessibility, speed, and a check that every claim has a source.
5. **Your changes.** You look at it on your computer and ask for changes, for as many rounds as you like. **You approve it.**
6. **Handoff.** A finished `out/` folder and a short guide for putting it online. The skill never publishes anything itself.

Everything is saved as it goes, so you can stop and continue another day, even in a different agent.

## What you get

- **Two ready themes, or a new one.** STRATA, the flip-dot wall with dark and light mode, or a scene invented for your work.
- **Projects that explain themselves.** On the wall, each project is acted out: a message that retries until it arrives, a phone that follows a laptop. Twelve pictures are included, and the skill can draw new ones.
- **Honest content.** Nothing is invented. Every number comes from your GitHub, your own words or a measurement.
- **Works for everyone.** Keyboard, screen readers, reduced motion, no WebGL, slow phones.
- **Your photo stays yours.** It is never sent to an image generator.

### Try a theme in a few minutes

This builds a sample site about a made-up person:

```bash
git clone https://github.com/Divy547/portfolio-orchestrator && cd portfolio-orchestrator
mkdir ../try && node skills/nextjs-cinematic-build/scripts/scaffold.mjs --root ../try --theme flip-dot --sample
cd ../try && npm install && npm run dev
```

Use `--theme descent` for STRATA.

## Inside

You only ever call the first skill. It runs the others.

| Skill | What it does |
|---|---|
| `portfolio-orchestrator` | Runs everything: questions, approvals, saved progress |
| `creative-direction` | Theme, colours, type, text, case studies, and the design references |
| `cinematic-assets` | Your photo, screenshots and recordings |
| `nextjs-cinematic-build` | The site and its themes |
| `qa-readiness` | Tests and the handoff guide |

The opening can also be a video clip you made yourself, a Blender render, or a clip generated with Higgsfield. That last one costs credits, so it runs under a limit you approve. Clips with a watermark are refused.

## Help and changes

Something broke, or you have an idea for a theme? [Open an issue](https://github.com/Divy547/portfolio-orchestrator/issues) or read [CONTRIBUTING.md](CONTRIBUTING.md). Made a site with it? Share the link in an issue, I'd love to see it.

[Changelog](CHANGELOG.md) · [Credits](CREDITS.md) · MIT License
