#!/usr/bin/env node
// Renders 2 or 3 candidate looks of the procedural hero so the user can pick by seeing, before the full build.
//   node scripts/look-preview.mjs [--variants .portfolio/review/looks.json] [--points 0.3,1]
// looks.json: [{ "id": "violet-gold", "label": "Violet and gold", "tokens": { "accent": "#9B8CFF", "accentAlt": "#E7C36A" }, "scene": { "fog": 1.2 } }, ...]
// Each variant is merged over content/site.json (tokens and hero.scene only), captured with capture-hero.mjs into
// .portfolio/review/looks/<id>/, and content/site.json is restored afterwards, even on failure. Zero credits.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = process.cwd();
const argv = process.argv.slice(2);
const arg = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const variantsFile = path.resolve(root, arg('variants', '.portfolio/review/looks.json'));
const points = arg('points', '0.3,1');
const siteFile = path.join(root, 'content', 'site.json');
if (!fs.existsSync(variantsFile)) { console.error(`Missing ${variantsFile}. Write the candidate looks first.`); process.exit(2); }
if (!fs.existsSync(siteFile)) { console.error('content/site.json missing: the look preview needs a draft site.json (tokens and hero.scene).'); process.exit(2); }

const variants = JSON.parse(fs.readFileSync(variantsFile, 'utf8'));
if (!Array.isArray(variants) || !variants.length || variants.length > 4) { console.error('looks.json must list 1 to 4 variants.'); process.exit(2); }
const original = fs.readFileSync(siteFile, 'utf8');
const base = JSON.parse(original.replace(/^﻿/, ''));
const win = process.platform === 'win32';
let failed = 0;
try {
  for (const v of variants) {
    if (!/^[a-z0-9-]+$/.test(v.id || '')) { console.error(`variant id "${v.id}" must be kebab-case`); failed++; continue; }
    const merged = { ...base, tokens: { ...base.tokens, ...(v.tokens || {}) }, hero: { ...base.hero, scene: { ...(base.hero?.scene || {}), ...(v.scene || {}) } } };
    fs.writeFileSync(siteFile, JSON.stringify(merged, null, 2));
    const out = path.join('.portfolio', 'review', 'looks', v.id);
    console.log(`\n== look "${v.id}" (${v.label || ''}) ==`);
    const r = spawnSync(process.execPath, [path.join('scripts', 'capture-hero.mjs'), '--out', out, '--points', points], { cwd: root, stdio: 'inherit', shell: win });
    if (r.status !== 0) { console.error(`capture failed for ${v.id}`); failed++; }
  }
} finally {
  fs.writeFileSync(siteFile, original);
  console.log('\ncontent/site.json restored.');
}
console.log(`Looks are in .portfolio/review/looks/<id>/ (${variants.length - failed} of ${variants.length} captured).`);
process.exit(failed ? 1 : 0);
