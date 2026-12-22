#!/usr/bin/env node
// Data integrity: strata recomputed independently from raw language bytes and compared to the snapshot
// AND to what the built pages render; every case-study claim sourced; no numbers smuggled into
// unsourced fields; portrait SSIM proof present.
import fs from 'node:fs';
import path from 'node:path';
import { rootArg, readJSON, walk, isMain, finish, budgets } from './common.mjs';

// Independent implementation of the contracts.md strata algorithm (do not import the build's copy).
function expectedStrata(languages) {
  const list = Object.keys(languages).map(name => [name, languages[name]]);
  list.sort((x, y) => y[1] - x[1] || (x[0] < y[0] ? -1 : x[0] > y[0] ? 1 : 0));
  const total = list.reduce((s, [, b]) => s + b, 0);
  if (total === 0) return [];
  const isSmall = ([, b]) => (b * 100) / total < 2;
  const smallCount = list.filter(isSmall).length;
  const rows = [];
  let otherBytes = 0;
  for (const item of list) {
    if (smallCount > 1 && isSmall(item)) otherBytes += item[1];
    else rows.push({ name: item[0], bytes: item[1] });
  }
  if (smallCount > 1) rows.push({ name: 'Other', bytes: otherBytes });
  const tenths = rows.map(r => (r.bytes * 1000) / total);
  const base = tenths.map(v => Math.floor(v));
  let left = 1000 - base.reduce((a, b) => a + b, 0);
  const rank = tenths.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (let j = 0; j < left; j++) base[rank[j][1]] += 1;
  return rows.map((r, i) => ({ name: r.name, pct: base[i] / 10 }));
}

const SOURCES = new Set(['repo', 'you-said', 'measured', 'resume']);

export function run(root) {
  const errors = [], warnings = [];
  const snap = readJSON(path.join(root, 'data', 'github.snapshot.json'), null);
  const projects = readJSON(path.join(root, 'content', 'projects.json'), { projects: [] }).projects;

  // 1. Snapshot strata match an independent recomputation.
  if (snap) {
    for (const [repo, r] of Object.entries(snap.repos || {})) {
      if (r.unavailable) continue;
      const exp = expectedStrata(r.languages || {});
      const got = (r.strata || []).map(s => ({ name: s.name, pct: s.pct }));
      if (JSON.stringify(exp) !== JSON.stringify(got)) errors.push({ check: 'strata-recompute', repo, expected: exp, got });
    }
  } else warnings.push({ check: 'snapshot', note: 'no data/github.snapshot.json: strata will be self-reported or absent' });

  // 2. Rendered percentages match the snapshot exactly; nothing rendered without a source.
  const rendered = new Map();
  for (const f of walk(path.join(root, 'out'), p => p.endsWith('.html'))) {
    const html = fs.readFileSync(f, 'utf8');
    for (const m of html.matchAll(/<li[^>]*data-lang="([^"]+)"[^>]*>/g)) {
      const tag = m[0];
      const repo = (tag.match(/data-strata-repo="([^"]+)"/) || [])[1] || null;
      const pct = (tag.match(/data-pct="([^"]+)"/) || [])[1];
      if (pct === undefined) continue; // self-reported rows carry no percentage
      const where = path.relative(root, f).split(path.sep).join('/');
      if (!repo) { errors.push({ check: 'rendered-strata', where, note: `percentage for ${m[1]} rendered without a repo source` }); continue; }
      const row = snap?.repos?.[repo]?.strata?.find(s => s.name === m[1]);
      if (!row) errors.push({ check: 'rendered-strata', where, repo, note: `${m[1]} rendered but absent from snapshot` });
      else if (row.pct.toFixed(1) !== pct) errors.push({ check: 'rendered-strata', where, repo, note: `${m[1]} rendered ${pct}% but snapshot says ${row.pct.toFixed(1)}%` });
      rendered.set(repo, (rendered.get(repo) || 0) + 1);
    }
  }
  for (const p of projects) {
    const r = p.repo && snap?.repos?.[p.repo];
    if (r && !r.unavailable && r.strata?.length && !rendered.has(p.repo)) warnings.push({ check: 'rendered-strata', repo: p.repo, note: 'verified strata exist but no page renders them' });
    if (r?.unavailable && !p.selfReportedStack) errors.push({ check: 'strata-source', project: p.slug, note: 'repo unavailable and no selfReportedStack' });
  }

  // 3. Claims are sourced; measured claims carry evidence; code is pinned.
  for (const p of projects) {
    const cs = p.caseStudy;
    if (!cs) { if (p.flagship) errors.push({ check: 'case-study', project: p.slug, note: 'flagship without caseStudy' }); continue; }
    const sourced = [...(cs.logic?.decisions || []), ...(cs.core?.outcomes || []), cs.memory, cs.metal, cs.metal?.hardestBug].filter(Boolean);
    for (const x of sourced) if (!SOURCES.has(x.source)) errors.push({ check: 'claim-source', project: p.slug, claim: x.decision || x.claim || 'section', note: `invalid source "${x.source}"` });
    for (const o of cs.core?.outcomes || []) if (o.source === 'measured' && !o.evidence) errors.push({ check: 'claim-evidence', project: p.slug, claim: o.claim });
    for (const c of cs.code || []) if (!/^[0-9a-f]{40}$/.test(c.commit || '')) errors.push({ check: 'code-pin', project: p.slug, path: c.path });
    // 4. Numbers in unsourced fields (years excluded) must be confirmed.
    const unsourced = { oneLiner: p.oneLiner, 'interface.summary': cs.interface?.summary, 'interface.audience': cs.interface?.audience, 'core.retrospective': cs.core?.retrospective };
    for (const [field, text] of Object.entries(unsourced)) {
      const nums = String(text || '').replace(/\b(19|20)\d{2}\b/g, '').match(/\d[\d.,]*\s*(%|x|ms|s|k|m|gb|mb|users|req)?/gi);
      if (nums) warnings.push({ check: 'unsourced-number', project: p.slug, field, numbers: nums });
    }
  }

  // 5. Portrait: untouched-photo proof.
  const man = readJSON(path.join(root, '.portfolio', 'asset-manifest.json'), null);
  if (man?.portrait?.status === 'ready') {
    const rep = readJSON(path.join(root, '.portfolio', 'review', 'portrait-ssim.json'), null);
    const min = budgets().portraitSsimMin;
    if (!rep || !(rep.min >= min)) errors.push({ check: 'portrait-ssim', note: `SSIM report missing or below ${min}` });
  } else if (man?.portrait?.status === 'drawn') {
    // The wall draws it from a tiny map. A larger map would be the photo itself.
    const map = path.join(root, 'public', 'media', 'portrait', 'tone.webp');
    if (!fs.existsSync(map)) errors.push({ check: 'portrait', note: 'drawn portrait without public/media/portrait/tone.webp' });
    else if (fs.statSync(map).size > 24 * 1024) errors.push({ check: 'portrait', note: 'tone.webp is too detailed: it must not be a readable photo (scripts/portrait-discs.py)' });
  } else warnings.push({ check: 'portrait', note: 'portrait pending: the initials placeholder ships' });

  return { ok: errors.length === 0, check: 'verify-data', errors, warnings };
}

if (isMain(import.meta.url)) finish(run(rootArg()));
