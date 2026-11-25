#!/usr/bin/env node
// Production-readiness checks that need no browser: gate strings in sync, nothing raw ships,
// metadata and SEO files present, site URL set, no source maps or secrets in out/.
import fs from 'node:fs';
import path from 'node:path';
import { rootArg, walk, isMain, finish } from './common.mjs';

export function run(root, { release = false } = {}) {
  const errors = [], warnings = [];
  const out = path.join(root, 'out');
  const rel = f => path.relative(root, f).split(path.sep).join('/');

  // 1. The five gate strings: identical in gates.ts and scrub.css.
  const gatesTs = path.join(root, 'src', 'lib', 'gates.ts');
  const css = path.join(root, 'src', 'styles', 'scrub.css');
  if (fs.existsSync(gatesTs) && fs.existsSync(css)) {
    // Only the HERO_GATES array: gates.ts also holds the procedural hero's own media query.
    const gatesSrc = fs.readFileSync(gatesTs, 'utf8');
    const gatesBlock = (gatesSrc.match(/HERO_GATES\s*=\s*\[([\s\S]*?)\]\s*as const/) || [])[1] || '';
    const gates = [...gatesBlock.matchAll(/'(\([^']+)'/g)].map(m => m[1]);
    const cssText = fs.readFileSync(css, 'utf8');
    const mediaLists = [...cssText.matchAll(/@media\s+([^{]+)\{/g)].map(m => m[1].trim().split(/\s*,\s*/));
    const gateList = mediaLists.find(l => l.length === 5);
    if (gates.length !== 5) errors.push({ check: 'gates', note: `expected 5 gate strings in gates.ts, found ${gates.length}` });
    else if (!gateList) errors.push({ check: 'gates', note: 'no 5-query @media gate list in scrub.css' });
    else gates.forEach((g, i) => { if (gateList[i] !== g) errors.push({ check: 'gates', note: `gate ${i + 1} differs: ts "${g}" vs css "${gateList[i]}"` }); });
  } else errors.push({ check: 'gates', note: 'gates.ts or scrub.css missing' });

  if (!fs.existsSync(path.join(out, 'index.html'))) {
    errors.push({ check: 'out', note: 'out/index.html missing' });
    return { ok: false, check: 'static', errors, warnings };
  }

  // 2. Nothing that should not ship.
  for (const f of walk(out)) {
    const r = rel(f);
    if (/\.map$/.test(r)) warnings.push({ check: 'hygiene', file: r, note: 'source map ships' });
    if (/(^|\/)(\.portfolio|raw|review|inbox)(\/|$)/.test(r)) errors.push({ check: 'hygiene', file: r, note: 'pipeline file inside out/' });
    if (/\.(env|pem|key)$|\.env\./.test(r)) errors.push({ check: 'hygiene', file: r, note: 'secret-like file inside out/' });
    if (/\.(html|js|txt|json)$/.test(r) && fs.statSync(f).size < 5e6) {
      const t = fs.readFileSync(f, 'utf8');
      if (/gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{30,}/.test(t)) errors.push({ check: 'secrets', file: r, note: 'GitHub token pattern found' });
    }
  }

  // 3. SEO and metadata.
  const home = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  for (const [name, re] of [
    ['title', /<title>[^<]{3,}<\/title>/], ['description', /<meta name="description" content="[^"]{20,}"/],
    ['canonical', /<link rel="canonical"/], ['og:title', /property="og:title"/], ['theme-color', /name="theme-color"/],
    ['lang', /<html[^>]+lang="/], ['json-ld', /application\/ld\+json/], ['skip-link', /href="#main"/],
  ]) if (!re.test(home)) errors.push({ check: 'metadata', note: `${name} missing on home` });
  for (const f of ['sitemap.xml', 'robots.txt']) if (!fs.existsSync(path.join(out, f))) errors.push({ check: 'seo', note: `${f} missing` });
  const usesLocalhost = /http:\/\/localhost/.test(home) || /localhost/.test(fs.existsSync(path.join(out, 'sitemap.xml')) ? fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8') : '');
  if (usesLocalhost) (release ? errors : warnings).push({ check: 'site-url', note: 'NEXT_PUBLIC_SITE_URL not set: canonical, OG and sitemap point at localhost. Set it before the final build.' });

  // 4. Every case-study route exists as a directory index (trailingSlash export).
  const projects = fs.existsSync(path.join(root, 'content', 'projects.json')) ? JSON.parse(fs.readFileSync(path.join(root, 'content', 'projects.json'), 'utf8')).projects : [];
  for (const p of projects.filter(x => x.flagship && x.caseStudy)) if (!fs.existsSync(path.join(out, 'work', p.slug, 'index.html'))) errors.push({ check: 'routes', note: `out/work/${p.slug}/index.html missing` });

  // 4b. The capture route is temporary: it must never ship.
  if (fs.existsSync(path.join(out, 'hero-capture')) || fs.existsSync(path.join(root, 'src', 'app', 'hero-capture'))) errors.push({ check: 'hygiene', note: 'the temporary hero-capture route is still present: re-run the build without it (scripts/capture-hero.mjs removes it)' });

  // 4c. Procedural hero: server HTML carries the poster and the captions, never a video; the scene is lazy.
  const man = fs.existsSync(path.join(root, '.portfolio', 'asset-manifest.json')) ? JSON.parse(fs.readFileSync(path.join(root, '.portfolio', 'asset-manifest.json'), 'utf8')) : null;
  if (man?.heroMode === 'procedural') {
    if (!/data-mode="procedural"/.test(home)) errors.push({ check: 'hero', note: 'manifest says procedural but the home page is not rendering the procedural hero' });
    if (/<video[\s>]/.test(home)) errors.push({ check: 'hero', note: 'a procedural hero must not ship a <video>' });
    if (!/class="scene-slot"/.test(home)) errors.push({ check: 'hero', note: 'scene slot missing from the home page' });
  }

  // 5. The scrub video is decorative and never in the HTML src (Blob path only).
  if (/<video[^>]+class="video"[^>]+src=/.test(home)) errors.push({ check: 'hero', note: 'hero video has a src in HTML: phones would download it' });

  return { ok: errors.length === 0, check: 'static', errors, warnings };
}

if (isMain(import.meta.url)) finish(run(rootArg(), { release: process.argv.includes('--release') }));
