#!/usr/bin/env node
// Copy gate: enforces references/copy-rules.md on content/*.json and on visible text in out/**/*.html.
import fs from 'node:fs';
import path from 'node:path';
import { rootArg, readJSON, walk, visibleText, isMain, finish } from './common.mjs';

const HARD = [
  { id: 'em-dash', re: /—/g },
  { id: 'stock-word', re: /\b(leverag\w*|seamless\w*|empower\w*|unlock\w*|robust|actionable|data-driven|solutions?)\b/gi },
  { id: 'ai-tell', re: /\b(testament|landscape|delv\w*|elevat\w*|tapestry|realm)\b|it['’]s not just\b|\bnot only\b[^.]{0,80}\bbut also\b|\bmany experts\b|\bthe future looks bright\b|\bin today['’]s fast-paced\b/gi },
  { id: 'dev-cliche', re: /\b(passionate|ninja|rockstar|guru|wizard|cutting-edge|bleeding-edge|synergy|hello world|tech enthusiast|problem solver|love to code|pixel-perfect)\b/gi },
  { id: 'todo', re: /\bTODO\b/g },
];
const VAGUE = /\b(scalable|performant|high-performance|efficient|blazing(?:ly)?(?: fast)?|lightning-fast|enterprise-grade|world-class|best-in-class)\b/i;

function sentences(text) { return text.split(/(?<=[.!?])\s+/); }

export function run(root) {
  const allow = readJSON(path.join(root, '.portfolio', 'copy-allow.json'), []);
  const errors = [], warnings = [];
  const sources = [];
  for (const rel of ['content/site.json', 'content/projects.json']) {
    const d = readJSON(path.join(root, rel));
    if (!d) continue;
    const strings = [];
    const collect = (v, p) => {
      if (typeof v === 'string') { if (!/^(https?:|mailto:|\/|#)/.test(v) && !/^[0-9a-f]{40}$/.test(v) && !/(^|\.)(snippet|path|lang|href|id|slug|repo|commit|family|source|entrance|align|kind|depthLabel)$/.test(p)) strings.push({ p, v }); }
      else if (Array.isArray(v)) v.forEach((x, i) => collect(x, `${p}[${i}]`));
      else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) if (k !== 'tokens' && k !== 'fonts' && k !== 'code') collect(x, p ? `${p}.${k}` : k);
    };
    collect(d, '');
    for (const s of strings) sources.push({ where: `${rel}:${s.p}`, text: s.v });
  }
  for (const f of walk(path.join(root, 'out'), p => p.endsWith('.html'))) {
    sources.push({ where: path.relative(root, f).split(path.sep).join('/'), text: visibleText(fs.readFileSync(f, 'utf8')) });
  }
  const strip = t => allow.reduce((acc, phrase) => acc.split(phrase).join(' '), t);
  for (const { where, text } of sources) {
    const t = strip(text);
    for (const rule of HARD) {
      for (const m of t.matchAll(rule.re)) {
        const i = m.index ?? 0;
        errors.push({ rule: rule.id, where, match: m[0], context: t.slice(Math.max(0, i - 40), i + 40) });
      }
    }
    for (const s of sentences(t)) {
      if (VAGUE.test(s) && !/\d/.test(s)) errors.push({ rule: 'vague-without-number', where, match: s.match(VAGUE)[0], context: s.slice(0, 160) });
      if (s.split(/\s+/).length > 32 && where.startsWith('content/')) warnings.push({ rule: 'long-sentence', where, context: s.slice(0, 120) });
    }
  }
  // de-duplicate (the same line appears in JSON and in HTML)
  const seen = new Set();
  const uniq = errors.filter(e => { const k = `${e.rule}|${e.match}|${e.context}`; if (seen.has(k)) return false; seen.add(k); return true; });
  return { ok: uniq.length === 0, check: 'copy-gate', errors: uniq, warnings };
}

if (isMain(import.meta.url)) finish(run(rootArg()));
