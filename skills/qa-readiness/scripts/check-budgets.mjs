#!/usr/bin/env node
// Static performance budgets measured on out/ (gzip sizes for JS/CSS/HTML; raw sizes for fonts/media).
// Lab numbers: Lighthouse (lighthouse.mjs) measures the timing budgets.
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { rootArg, readJSON, walk, isMain, finish, budgets } from './common.mjs';

const kb = n => Math.round((n / 1024) * 10) / 10;
const gz = f => zlib.gzipSync(fs.readFileSync(f), { level: 9 }).length;

function pageAssets(outDir, htmlFile) {
  const html = fs.readFileSync(htmlFile, 'utf8');
  const local = u => path.join(outDir, decodeURIComponent(u.split('?')[0]).replace(/^\//, ''));
  // noModule scripts (Next's legacy polyfills) are never downloaded by modern browsers.
  const scripts = [...html.matchAll(/<script([^>]+)>/g)].filter(m => !/nomodule/i.test(m[1])).map(m => (m[1].match(/src="([^"]+)"/) || [])[1]).filter(u => u && u.startsWith('/'));
  const styles = [...html.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g), ...html.matchAll(/<link[^>]+href="([^"]+)"[^>]+rel="stylesheet"/g)].map(m => m[1]).filter(u => u.startsWith('/'));
  const fonts = [...html.matchAll(/<link[^>]+href="([^"]+\.woff2)"/g)].map(m => m[1]);
  const exist = l => [...new Set(l)].map(local).filter(f => fs.existsSync(f));
  return { html: gz(htmlFile), js: exist(scripts).reduce((s, f) => s + gz(f), 0), css: exist(styles).reduce((s, f) => s + gz(f), 0), preloadedFonts: exist(fonts).reduce((s, f) => s + fs.statSync(f).size, 0) };
}

export function run(root) {
  const B = budgets();
  const out = path.join(root, 'out');
  const errors = [], warnings = [], measured = {};
  if (!fs.existsSync(path.join(out, 'index.html'))) return { ok: false, check: 'budgets', errors: [{ note: 'out/index.html missing: run the build first' }], warnings, measured };

  // JS per page
  const home = pageAssets(out, path.join(out, 'index.html'));
  measured.home = { htmlKbGz: kb(home.html), jsKbGz: kb(home.js), cssKbGz: kb(home.css), preloadedFontsKb: kb(home.preloadedFonts) };
  if (home.js / 1024 > B.jsKbGz.home) errors.push({ budget: 'jsKbGz.home', limit: B.jsKbGz.home, actual: kb(home.js) });
  const cases = walk(path.join(out, 'work'), p => p.endsWith('index.html'));
  for (const f of cases) {
    const a = pageAssets(out, f);
    const rel = path.relative(out, f).split(path.sep).join('/');
    measured[rel] = { jsKbGz: kb(a.js) };
    if (a.js / 1024 > B.jsKbGz.caseStudy) errors.push({ budget: 'jsKbGz.caseStudy', page: rel, limit: B.jsKbGz.caseStudy, actual: kb(a.js) });
  }

  // Lazy JS: chunks that no page references in its HTML (the dynamically imported WebGL scene). Not in the critical path.
  const referenced = new Set();
  for (const f of [path.join(out, 'index.html'), path.join(out, '404.html'), ...cases]) for (const m of fs.readFileSync(f, 'utf8').matchAll(/\/_next\/static\/chunks\/[^"']+\.js/g)) referenced.add(m[0]);
  let lazy = 0;
  for (const f of walk(path.join(out, '_next', 'static', 'chunks'), p => p.endsWith('.js'))) {
    const rel = '/' + path.relative(out, f).split(path.sep).join('/');
    if (!referenced.has(rel) && !/polyfills|webpack-|\/(framework|main)-|\/pages\//.test(rel)) lazy += gz(f); // the pages-router runtime never loads in an app-router export
  }
  measured.lazyJs = { kbGz: kb(lazy), note: 'loaded after first paint' };
  if (lazy / 1024 > B.lazyJsKbGz.home) errors.push({ budget: 'lazyJsKbGz.home', limit: B.lazyJsKbGz.home, actual: kb(lazy) });

  // Fonts: the files an English page actually downloads = @font-face blocks whose unicode-range covers Basic Latin.
  // (next/font self-hosts every subset file; browsers fetch only the ranges a page uses.)
  const cssText = walk(path.join(out, '_next', 'static'), p => p.endsWith('.css')).map(f => fs.readFileSync(f, 'utf8')).join('\n');
  const latin = new Set();
  for (const m of cssText.matchAll(/@font-face\s*\{([^}]*)\}/g)) {
    const range = (m[1].match(/unicode-range:([^;}]*)/i) || [])[1];
    const url = (m[1].match(/url\(([^)]+\.woff2)\)/) || [])[1];
    if (url && (!range || /u\+00\?\?|u\+0+-0*(00)?ff\b|u\+0000-00ff/i.test(range))) latin.add(url.replace(/["']/g, ''));
  }
  const fontFiles = [...latin].map(u => path.join(out, u.replace(/^\//, ''))).filter(f => fs.existsSync(f));
  const fontBytes = fontFiles.reduce((s, f) => s + fs.statSync(f).size, 0);
  measured.fonts = { files: fontFiles.length, totalKb: kb(fontBytes), note: 'Latin subsets referenced by @font-face' };
  if (fontFiles.length > B.fonts.maxFiles) errors.push({ budget: 'fonts.maxFiles', limit: B.fonts.maxFiles, actual: fontFiles.length });
  if (fontBytes / 1024 > B.fonts.maxTotalKb) errors.push({ budget: 'fonts.maxTotalKb', limit: B.fonts.maxTotalKb, actual: kb(fontBytes) });

  // Images: the best format each browser picks must be small; JPEG fallback gets more room.
  const imgs = walk(path.join(out, 'media'), p => /\.(avif|webp|jpg)$/.test(p));
  const byBase = {};
  for (const f of imgs) { const m = f.match(/^(.*)\.(avif|webp|jpg)$/); (byBase[m[1]] ||= {})[m[2]] = fs.statSync(f).size; }
  for (const [base, sizes] of Object.entries(byBase)) {
    const best = sizes.avif ?? sizes.webp ?? sizes.jpg;
    const rel = path.relative(out, base).split(path.sep).join('/');
    if (best / 1024 > B.imageKb.bestFormatMax) errors.push({ budget: 'imageKb.bestFormatMax', file: rel, limit: B.imageKb.bestFormatMax, actual: kb(best) });
    if (sizes.jpg && sizes.jpg / 1024 > B.imageKb.jpgFallbackMax) warnings.push({ budget: 'imageKb.jpgFallbackMax', file: rel, actual: kb(sizes.jpg) });
  }

  // Hero video
  const man = readJSON(path.join(root, '.portfolio', 'asset-manifest.json'), null);
  const plan = readJSON(path.join(root, '.portfolio', 'generation-plan.json'), {});
  const tierMb = plan.tier === 2 ? B.heroVideoMb.tier2 : B.heroVideoMb.tier1;
  for (const v of man?.hero?.video || []) {
    if (v.width >= 1600 && v.bytes / 1e6 > tierMb) errors.push({ budget: `heroVideoMb.tier${plan.tier === 2 ? 2 : 1}`, file: v.src, limit: tierMb, actual: Math.round(v.bytes / 1e5) / 10 });
  }

  // Initial transfer estimates (video excluded; poster for desktop, static image for mobile)
  const pickImg = (set, w) => {
    if (!set) return 0;
    const width = set.widths.filter(x => x <= w).pop() ?? set.widths[0];
    const fmt = set.formats.includes('avif') ? 'avif' : set.formats.includes('webp') ? 'webp' : 'jpg';
    const f = path.join(out, `${set.base}-${width}.${fmt}`.replace(/^\//, ''));
    return fs.existsSync(f) ? fs.statSync(f).size : 0;
  };
  const shell = home.html + home.js + home.css + fontBytes;
  const desktop = shell + pickImg(man?.hero?.poster, 1920);
  const mobile = shell + pickImg(man?.heroMode === 'procedural' ? man?.hero?.poster : (man?.hero?.ending ?? man?.hero?.poster), 1280);
  measured.initialTransfer = { desktopKb: kb(desktop), mobileKb: kb(mobile), note: 'estimate: shell + hero image, excluding the scrub video' };
  if (desktop / 1024 > B.initialTransferKb.desktopExcludingVideo) errors.push({ budget: 'initialTransferKb.desktopExcludingVideo', limit: B.initialTransferKb.desktopExcludingVideo, actual: kb(desktop) });
  if (mobile / 1024 > B.initialTransferKb.mobile) errors.push({ budget: 'initialTransferKb.mobile', limit: B.initialTransferKb.mobile, actual: kb(mobile) });

  return { ok: errors.length === 0, check: 'budgets', errors, warnings, measured };
}

if (isMain(import.meta.url)) finish(run(rootArg()));
