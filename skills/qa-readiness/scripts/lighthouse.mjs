#!/usr/bin/env node
// Lighthouse (mobile + desktop) against out/ served locally. Writes .portfolio/qa/lighthouse-*.json
// and returns scores vs references/budgets.json. Uses installed Chrome, else Playwright's Chromium.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { freePort, rootArg, isMain, finish, budgets } from './common.mjs';

const win = process.platform === 'win32';
const npx = win ? 'npx.cmd' : 'npx';
const LH = 'lighthouse@13.6.0';

export function chromePath(root) {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return { path: process.env.CHROME_PATH, real: true };
  const candidates = win
    ? [`${process.env['PROGRAMFILES']}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env['PROGRAMFILES(X86)']}\\Google\\Chrome\\Application\\chrome.exe`, `${process.env.LOCALAPPDATA}\\Google\\Chrome\\Application\\chrome.exe`]
    : process.platform === 'darwin' ? ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'] : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'];
  const found = candidates.find(p => p && fs.existsSync(p));
  if (found) return { path: found, real: true };
  try {
    const req = createRequire(path.join(root, 'package.json'));
    const p = req('playwright-core').chromium.executablePath();
    if (fs.existsSync(p)) return { path: p, real: false };
  } catch { /* not installed */ }
  return null;
}

/** True when this browser draws WebGL on the processor (no GPU: most CI machines, containers, many WSL setups). */
async function drawsInSoftware(root, executablePath) {
  try {
    const browser = await createRequire(path.join(root, 'package.json'))('playwright-core').chromium.launch({ executablePath, args: ['--headless=new'] });
    try {
      const page = await browser.newPage();
      const name = await page.evaluate(() => { const gl = document.createElement('canvas').getContext('webgl'), x = gl?.getExtension('WEBGL_debug_renderer_info'); return gl ? String(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)) : ''; });
      return /swiftshader|llvmpipe|software|basic render/i.test(name);
    } finally { await browser.close(); }
  } catch { return false; } // not known: keep the strict result
}

async function waitFor(url, ms) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    try { const r = await fetch(url); if (r.ok) return true; } catch { /* not up yet */ }
    await new Promise(r => setTimeout(r, 300));
  }
  return false;
}

export async function run(root) {
  const B = budgets().lighthouse;
  const errors = [], warnings = [], measured = {};
  const chrome = chromePath(root);
  if (!chrome) return { ok: false, check: 'lighthouse', errors: [{ note: 'No Chrome or Playwright Chromium found. Run: npx playwright install chromium' }], warnings, measured };
  if (!chrome.real) warnings.push({ note: 'Using Playwright Chromium (no installed Chrome found); scores are still lab numbers.' });
  const port = await freePort();
  const lhCwd = fs.mkdtempSync(path.join(os.tmpdir(), 'lh-'));
  const server = spawn(npx, ['serve', 'out', '-l', String(port), '--no-clipboard'], { cwd: root, shell: win, stdio: 'ignore' });
  try {
    if (!(await waitFor(`http://localhost:${port}/`, 30000))) return { ok: false, check: 'lighthouse', errors: [{ note: 'local server did not start' }], warnings, measured };
    // Lab runs vary (TBT measured 21 to 330 ms on one unchanged build under 4x CPU throttling), so each
    // mode runs RUNS times and every metric is the median. A single run must never gate a release.
    const RUNS = Number(process.env.LH_RUNS || 3);
    const median = a => { const s = a.filter(Number.isFinite).sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; };
    const measure = (mode, count, name = '', flags = '') => {
      const runs = [];
      for (let i = 0; i < count; i++) {
        const outFile = path.join(root, '.portfolio', 'qa', `lighthouse-${mode}${name}-${i + 1}.json`);
        fs.mkdirSync(path.dirname(outFile), { recursive: true });
        const args = ['-y', LH, `http://localhost:${port}/`, '--quiet', '--output=json', `--output-path=${outFile}`,
          '--only-categories=performance,accessibility,best-practices,seo', `--chrome-flags=--headless=new --no-first-run${flags}`, ...(mode === 'desktop' ? ['--preset=desktop'] : [])];
        // cwd is a throwaway temp folder: under WSL, Lighthouse's Chrome launcher creates its profile folder (named like a
        // Windows path) in the working directory, and every run left one in the project. Output paths are absolute.
        const r = spawnSync(npx, args, { cwd: lhCwd, encoding: 'utf8', shell: win, env: { ...process.env, CHROME_PATH: chrome.path }, timeout: 240000 });
        if (r.status !== 0 || !fs.existsSync(outFile)) { warnings.push({ mode, run: i + 1, note: `lighthouse run failed: ${(r.stderr || '').slice(-400)}` }); continue; }
        const j = JSON.parse(fs.readFileSync(outFile, 'utf8'));
        const score = k => Math.round((j.categories[k]?.score ?? 0) * 100);
        runs.push({
          performance: score('performance'), accessibility: score('accessibility'), 'best-practices': score('best-practices'), seo: score('seo'),
          lcpMs: Math.round(j.audits['largest-contentful-paint']?.numericValue ?? NaN),
          cls: Math.round((j.audits['cumulative-layout-shift']?.numericValue ?? NaN) * 1000) / 1000,
          tbtMs: Math.round(j.audits['total-blocking-time']?.numericValue ?? NaN),
        });
      }
      return runs;
    };
    for (const mode of ['mobile', 'desktop']) {
      const runs = measure(mode, RUNS);
      if (!runs.length) { errors.push({ mode, note: 'every lighthouse run failed' }); continue; }
      const m = Object.fromEntries(Object.keys(runs[0]).map(k => [k, median(runs.map(r => r[k]))]));
      m.runs = runs.length;
      m.spread = { tbtMs: runs.map(r => r.tbtMs), performance: runs.map(r => r.performance) };
      measured[mode] = m;
      const lim = B[mode];
      for (const k of ['performance', 'accessibility', 'best-practices', 'seo']) if (m[k] < lim[k]) errors.push({ mode, metric: k, limit: lim[k], actual: m[k] });
      for (const k of ['lcpMs', 'cls', 'tbtMs']) if (!(m[k] <= lim[k])) errors.push({ mode, metric: k, limit: lim[k], actual: m[k] });
      // Without a GPU the browser draws WebGL on the processor, and every frame counts as blocking time. That says
      // nothing about a visitor's phone. Only then: measure again without WebGL. If the rest of the page meets the
      // budget, the two speed numbers become a warning to check on the published site.
      const speed = errors.filter(e => e.mode === mode && ['performance', 'tbtMs'].includes(e.metric));
      if (!speed.length || !(await drawsInSoftware(root, chrome.path))) continue;
      const [off] = measure(mode, 1, '-no-webgl', ' --disable-3d-apis');
      m.withoutWebGL = off && { performance: off.performance, tbtMs: off.tbtMs };
      if (!off || off.performance < lim.performance || !(off.tbtMs <= lim.tbtMs)) continue;
      for (const e of speed) errors.splice(errors.indexOf(e), 1);
      warnings.push({ mode, note: `This computer has no GPU for the browser, so the ${mode} speed (${m.performance}, ${m.tbtMs} ms blocked) is not a real one. Without WebGL the page scores ${off.performance}. Run Lighthouse on the published address before calling it fast.` });
    }
  } finally {
    try { if (typeof lhCwd === 'string') fs.rmSync(lhCwd, { recursive: true, force: true }); } catch { /* best effort */ }
    if (win) spawnSync('taskkill', ['/pid', String(server.pid), '/T', '/F'], { stdio: 'ignore' });
    else server.kill('SIGTERM');
  }
  return { ok: errors.length === 0, check: 'lighthouse', errors, warnings, measured, note: 'Lab numbers from a local static server; real numbers depend on the host and CDN.' };
}

if (isMain(import.meta.url)) run(rootArg()).then(finish);
