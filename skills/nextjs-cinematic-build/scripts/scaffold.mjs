#!/usr/bin/env node
// Copies a ready-made theme into the portfolio project. Zero dependencies, no network, installs nothing.
// Usage: node scaffold.mjs --root <site> --theme <descent|flip-dot> [--force] [--sample]
//   --force    replace files that already exist and differ (each old copy is kept as <file>.bak)
//   --sample   also copy the fictional sample content, to try a theme before there is real content
// content/, data/, public/ and .portfolio/ belong to the person: apart from --sample in an empty project, nothing in
// them is ever written. Any other theme starts from descent (see references/custom-scene.md).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SKILL = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const opt = k => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : undefined; };
const stop = m => { console.error(m); process.exit(2); };

/** Files of the base templates that only the STRATA descent (and scenes built from it) uses. */
const DESCENT_ONLY = new Set([
  'src/app/icon.svg', 'src/styles/motion.css', 'src/styles/proof.css',
  ...['ContactActions', 'CoreSample', 'DepthReadout', 'EventPipeline', 'HeroParts', 'ProceduralHero', 'ScrubHero', 'StackMap', 'StrataField', 'TraceMargins'].map(n => `src/components/${n}.tsx`),
  'src/components/hero/HeroScene.tsx', 'src/components/hero/path.ts', 'src/components/hero/shaders.ts',
]);
const THEMES = {
  descent: { layers: ['templates'], skip: new Set() },
  'flip-dot': { layers: ['templates', 'templates-wall'], skip: DESCENT_ONLY },
};

const theme = opt('theme'), root = path.resolve(opt('root') ?? process.cwd());
if (!THEMES[theme]) stop(`--theme must be one of: ${Object.keys(THEMES).join(', ')}`);
if (root === SKILL || root.startsWith(SKILL + path.sep)) stop('--root must be the portfolio project, not this skill');

const list = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => (e.isDirectory() ? list(path.join(dir, e.name), base) : [path.relative(base, path.join(dir, e.name)).split(path.sep).join('/')]));
/** Where each file comes from: a later layer wins. */
const plan = new Map();
for (const layer of THEMES[theme].layers) {
  const dir = path.join(SKILL, layer);
  for (const rel of list(dir)) if (layer !== 'templates' || !THEMES[theme].skip.has(rel)) plan.set(rel, path.join(dir, rel));
}

const force = argv.includes('--force'), done = { created: [], same: 0, replaced: [], kept: [] };
for (const [rel, src] of plan) {
  const dst = path.join(root, rel);
  if (fs.existsSync(dst)) {
    if (fs.readFileSync(dst).equals(fs.readFileSync(src))) { done.same++; continue; }
    if (!force) { done.kept.push(rel); continue; }
    fs.copyFileSync(dst, `${dst}.bak`); done.replaced.push(rel);
  } else done.created.push(rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}
// Left over from another theme: named, never deleted.
const leftovers = [...list(path.join(SKILL, 'templates')), ...list(path.join(SKILL, 'templates-wall'))].filter((rel, i, all) => all.indexOf(rel) === i && !plan.has(rel) && fs.existsSync(path.join(root, rel)));

let sample = 'not asked for';
if (argv.includes('--sample')) {
  if (fs.existsSync(path.join(root, 'content', 'site.json'))) sample = 'skipped: this project has content already';
  else {
    for (const dir of ['shared', theme]) for (const rel of list(path.join(SKILL, 'examples', dir))) {
      const dst = path.join(root, rel.replace(/^portfolio-run(?=[\\/])/, '.portfolio')); // stored without the dot: git and installers skip dot folders
      if (fs.existsSync(dst)) continue;
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      fs.copyFileSync(path.join(SKILL, 'examples', dir, rel), dst);
    }
    sample = 'copied: a fictional person. Replace all of it before anything is published';
  }
}
console.log(JSON.stringify({ ok: !done.kept.length, theme, root, created: done.created.length, same: done.same, replaced: done.replaced, kept: done.kept, leftovers, sample,
  ...(done.kept.length ? { note: 'kept: these files exist and differ. They may hold work. Compare them, or use --force (old copies are saved as .bak)' } : {}),
  ...(leftovers.length ? { leftoversNote: 'files of another theme: delete them, or typecheck and lint may fail' } : {}) }, null, 2));
process.exit(done.kept.length ? 1 : 0);
