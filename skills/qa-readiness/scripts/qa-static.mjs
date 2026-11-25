#!/usr/bin/env node
// Runs every no-browser check and writes .portfolio/qa/static.json. Exit 0 only if all pass.
// Usage: node qa-static.mjs --root <site> [--release]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { rootArg } from './common.mjs';
import { run as copyGate } from './copy-gate.mjs';
import { run as verifyData } from './verify-data.mjs';
import { run as budgetsCheck } from './check-budgets.mjs';
import { run as staticChecks } from './static-checks.mjs';

const root = rootArg();
const release = process.argv.includes('--release');
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
const tool = (name, args) => {
  const r = spawnSync(npx, args, { cwd: root, encoding: 'utf8', shell: process.platform === 'win32' });
  return { check: name, ok: r.status === 0, output: ((r.stdout || '') + (r.stderr || '')).slice(-4000) };
};

const results = [
  tool('typecheck', ['tsc', '--noEmit']),
  tool('lint', ['eslint', '.', '--max-warnings=0']),
  staticChecks(root, { release }),
  copyGate(root),
  verifyData(root),
  budgetsCheck(root),
];
const ok = results.every(r => r.ok);
const report = { at: new Date().toISOString(), ok, release, results };
const file = path.join(root, '.portfolio', 'qa', 'static.json');
fs.mkdirSync(path.dirname(file), { recursive: true });
fs.writeFileSync(file, JSON.stringify(report, null, 2) + '\n');
for (const r of results) {
  const n = (r.errors || []).length;
  console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.check}${n ? `  (${n} error${n > 1 ? 's' : ''})` : ''}${(r.warnings || []).length ? `  [${r.warnings.length} warning(s)]` : ''}`);
}
console.log(`\n${ok ? 'All static checks passed.' : 'Static checks failed.'} Details: ${path.relative(root, file)}`);
process.exit(ok ? 0 : 1);
