#!/usr/bin/env node
// Real-browser QA: Playwright suite (desktop in installed Chrome when present, mobile emulation)
// plus Lighthouse. Installs the test templates on first run. Writes .portfolio/qa/browser.json.
// Usage: node qa-browser.mjs --root <site> [--skip-lighthouse | --playwright-only]
// --playwright-only is for CI machines without a GPU: the exit code covers the tests, but browser.json still
// says ok: false, because a finished site needs Lighthouse too.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { freePort, rootArg, SKILL_DIR } from './common.mjs';
import { run as lighthouse, chromePath } from './lighthouse.mjs';

const root = rootArg();
const win = process.platform === 'win32';
const npx = win ? 'npx.cmd' : 'npx';

// 1. Install templates if missing. Never overwrite local edits, except an older template: a copy with no
//    "qa-template-version" marker, or a lower version number than the current template, is backed up to
//    <file>.bak and replaced (re-apply any local edits from the .bak). Same or newer versions are left alone.
const versionOf = text => { const m = /qa-template-version:\s*(\d+)/.exec(text); return m ? Number(m[1]) : 0; };
for (const rel of ['playwright.config.ts', 'tests/portfolio.spec.ts']) {
  const dst = path.join(root, rel);
  const src = path.join(SKILL_DIR, 'templates', rel);
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  if (!fs.existsSync(dst)) { fs.copyFileSync(src, dst); continue; }
  if (versionOf(fs.readFileSync(dst, 'utf8')) < versionOf(fs.readFileSync(src, 'utf8'))) {
    fs.copyFileSync(dst, `${dst}.bak`); fs.copyFileSync(src, dst);
    console.log(`Updated ${rel} to the current QA template (old copy saved as ${rel}.bak)`);
  }
}
fs.mkdirSync(path.join(root, '.portfolio', 'qa'), { recursive: true });
fs.copyFileSync(path.join(SKILL_DIR, 'references', 'budgets.json'), path.join(root, '.portfolio', 'qa', 'budgets.json'));

// 2. Playwright. Desktop uses installed Chrome (H.264) when available.
const chrome = chromePath(root);
const env = { ...process.env, QA_PORT: String(await freePort()), ...(chrome?.real ? { PW_CHANNEL: 'chrome' } : {}) };
fs.rmSync(path.join(root, '.portfolio', 'qa', 'playwright.json'), { force: true }); // never read an older run's result
const pw = spawnSync(npx, ['playwright', 'test'], { cwd: root, encoding: 'utf8', shell: win, env, timeout: 30 * 60 * 1000 });
const reportFile = path.join(root, '.portfolio', 'qa', 'playwright.json');
const tests = [];
if (fs.existsSync(reportFile)) {
  const rep = JSON.parse(fs.readFileSync(reportFile, 'utf8'));
  const walkSuite = s => {
    for (const spec of s.specs || []) for (const t of spec.tests || []) {
      const last = t.results?.[t.results.length - 1];
      tests.push({ title: spec.title, project: t.projectName, status: last?.status ?? t.status, skipReason: (t.annotations || []).map(a => a.description).filter(Boolean).join('; ') || undefined, error: last?.error?.message?.slice(0, 600) });
    }
    for (const c of s.suites || []) walkSuite(c);
  };
  for (const s of rep.suites || []) walkSuite(s);
}
const failed = tests.filter(t => !['passed', 'skipped'].includes(t.status));
const playwright = { check: 'playwright', ok: pw.status === 0 && failed.length === 0 && tests.length > 0, browser: chrome?.real ? 'installed Chrome (desktop)' : 'Playwright Chromium', tests, failed, output: tests.length ? undefined : ((pw.stdout || '') + (pw.stderr || '')).slice(-3000) };

// 3. Lighthouse.
const testsOnly = process.argv.includes('--playwright-only');
const lh = testsOnly || process.argv.includes('--skip-lighthouse') ? { check: 'lighthouse', ok: false, skipped: true, errors: [{ note: 'skipped by flag' }] } : await lighthouse(root);

const report = { at: new Date().toISOString(), ok: playwright.ok && lh.ok, results: [playwright, lh] };
fs.writeFileSync(path.join(root, '.portfolio', 'qa', 'browser.json'), JSON.stringify(report, null, 2) + '\n');
console.log(`${playwright.ok ? 'PASS' : 'FAIL'}  playwright  (${tests.filter(t => t.status === 'passed').length} passed, ${failed.length} failed, ${tests.filter(t => t.status === 'skipped').length} skipped)`);
for (const t of failed) console.log(`   - [${t.project}] ${t.title}: ${t.error?.split('\n')[0] ?? t.status}`);
console.log(`${lh.ok ? 'PASS' : 'FAIL'}  lighthouse  ${JSON.stringify(lh.measured ?? {})}`);
process.exit((testsOnly ? playwright.ok : report.ok) ? 0 : 1);
