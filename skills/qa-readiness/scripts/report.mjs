#!/usr/bin/env node
// Assembles .portfolio/qa-report.md from the QA JSON, the ledger and run-state, and writes
// DEPLOY-HANDOFF.md from the template (site-specific values filled in). Never deploys anything.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { rootArg, readJSON, SKILL_DIR } from './common.mjs';

const root = rootArg();
const q = f => readJSON(path.join(root, '.portfolio', 'qa', f), null);
const stat = q('static.json'), browser = q('browser.json');
const manifest = readJSON(path.join(root, '.portfolio', 'asset-manifest.json'), {});
const site = readJSON(path.join(root, 'content', 'site.json'), { person: {} });
const ledger = fs.existsSync(path.join(root, '.portfolio', 'credits.ledger.jsonl'))
  ? fs.readFileSync(path.join(root, '.portfolio', 'credits.ledger.jsonl'), 'utf8').split(/\r?\n/).filter(Boolean).map(l => JSON.parse(l)) : [];
const cap = [...ledger].reverse().find(r => r.t === 'cap');
const spent = ledger.filter(r => r.t === 'settle').reduce((a, r) => a + Math.max(0, r.charge || 0), 0);
const state = readJSON(path.join(root, '.portfolio', 'run-state.json'), { steps: {} });

const line = r => `| ${r.check} | ${r.ok ? 'pass' : r.skipped ? 'skipped' : 'FAIL'} | ${(r.errors || []).length} | ${(r.warnings || []).length} |`;
const budgets = stat?.results?.find(r => r.check === 'budgets')?.measured;
const lh = browser?.results?.find(r => r.check === 'lighthouse')?.measured;
const pw = browser?.results?.find(r => r.check === 'playwright');
const blocked = Object.entries(state.steps).filter(([, s]) => ['blocked', 'skipped', 'failed'].includes(s.status)).map(([id, s]) => `- \`${id}\`: ${s.status}${s.reason ? `, ${s.reason}` : ''}`);

const md = `# QA report

Generated ${new Date().toISOString()}. Hero mode: **${manifest.heroMode ?? 'unknown'}** (source: ${manifest.provenance ?? 'unknown'}). Portrait: **${manifest.portrait?.status ?? 'unknown'}**${manifest.portrait?.ssimMin ? ` (SSIM min ${manifest.portrait.ssimMin})` : ''}.

## Checks

| Check | Result | Errors | Warnings |
|---|---|---|---|
${[...(stat?.results ?? []), ...(browser?.results ?? [])].map(line).join('\n') || '| (no QA results yet) | | | |'}

## Measured budgets (lab)

${budgets ? '```json\n' + JSON.stringify(budgets, null, 2) + '\n```' : 'Not measured.'}

## Lighthouse (local static server)

${lh ? Object.entries(lh).map(([mode, m]) => `- **${mode}**: performance ${m.performance}, accessibility ${m.accessibility}, best practices ${m['best-practices']}, SEO ${m.seo}, LCP ${m.lcpMs} ms, CLS ${m.cls}, TBT ${m.tbtMs} ms`).join('\n') : 'Not run.'}

## Browser tests

${pw ? `${pw.tests.filter(t => t.status === 'passed').length} passed, ${pw.failed.length} failed, ${pw.tests.filter(t => t.status === 'skipped').length} skipped (${pw.browser}).\n\n${pw.tests.filter(t => t.status === 'skipped' && t.skipReason).map(t => `- skipped [${t.project}] ${t.title}: ${t.skipReason}`).join('\n')}` : 'Not run.'}

## Credits

Spent ${spent}${cap ? ` of an approved cap of ${cap.cap}` : ' (no paid generation)'}.

## Open items

${blocked.length ? blocked.join('\n') : 'None.'}
`;
fs.mkdirSync(path.join(root, '.portfolio', 'qa'), { recursive: true });
fs.writeFileSync(path.join(root, '.portfolio', 'qa-report.md'), md);

const tpl = fs.readFileSync(path.join(SKILL_DIR, 'templates', 'DEPLOY-HANDOFF.md'), 'utf8');
const handoff = tpl
  // The skills may live in the project (.claude/skills) or in the user's home folder: print a path that works
  // from the project root without writing a home-folder path into a file that may be committed.
  .replaceAll('{{QA_STATIC}}', (() => { const rel = path.relative(root, path.join(SKILL_DIR, 'scripts', 'qa-static.mjs')); return rel.startsWith('..') || path.isAbsolute(rel) ? '<skills folder>/qa-readiness/scripts/qa-static.mjs' : rel.split(path.sep).join('/'); })())
  .replaceAll('{{NAME}}', site.person?.name ?? 'the portfolio')
  .replaceAll('{{HERO_MODE}}', manifest.heroMode ?? 'unknown')
  .replaceAll('{{HERO_NOTE}}', manifest.heroMode === 'video'
    ? 'a video hero: `/media/hero/*.mp4` is fetched whole by the page, so Range support is not required. Do not let the host transcode it.'
    : manifest.heroMode === 'procedural'
      ? 'a WebGL scene drawn in the visitor browser: there is no video file and nothing special to configure. The scene script is a separate cached chunk under `/_next/static/`; it needs the same long-cache setting as the rest of that folder.'
      : 'a still or code-drawn hero: nothing special to configure.')
  .replaceAll('{{PORTRAIT}}', { ready: 'included', drawn: 'drawn by the wall from a small map (the photo itself is not on the site)' }[manifest.portrait?.status] ?? 'pending (a placeholder with the initials ships)');
// A handoff that somebody edited (a real address, deploy notes) is never overwritten: the new text goes beside it.
const target = path.join(root, 'DEPLOY-HANDOFF.md'), mark = path.join(root, '.portfolio', 'qa', 'handoff.sha256');
const sha = t => crypto.createHash('sha256').update(t).digest('hex');
const mine = !fs.existsSync(target) || (fs.existsSync(mark) && fs.readFileSync(mark, 'utf8').trim() === sha(fs.readFileSync(target, 'utf8')));
if (mine) { fs.writeFileSync(target, handoff); fs.writeFileSync(mark, sha(handoff) + '\n'); }
else fs.writeFileSync(path.join(root, '.portfolio', 'DEPLOY-HANDOFF.new.md'), handoff);
console.log(mine ? 'Wrote .portfolio/qa-report.md and DEPLOY-HANDOFF.md' : 'Wrote .portfolio/qa-report.md. DEPLOY-HANDOFF.md has been edited, so it was kept; the fresh version is .portfolio/DEPLOY-HANDOFF.new.md');
