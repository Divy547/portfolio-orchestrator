#!/usr/bin/env node
// Resumable run-state machine for the portfolio pipeline.
// Usage: node runstate.mjs <init|status|next|start|done|skip|block|fail|invalidate|verify|provider|meta-set|meta-get> [step] --root <site>
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs, rootFrom, die, readJSON, writeJSONAtomic, pathHash, sha256, now, readLedger, planHash, out } from './lib.mjs';

// The canonical pipeline. deps = hard (must be done). soft = must be settled (done | skipped | blocked).
export const STEPS = [
  { id: 'preflight', outputs: ['.portfolio/preflight.json'] },
  { id: 'intake', deps: ['preflight'], outputs: ['.portfolio/intake.json'] },
  { id: 'creative', deps: ['intake'], outputs: ['.portfolio/design-package.md', 'content/site.json', 'content/projects.json', '.portfolio/generation-plan.json'] },
  { id: 'approval-a', gate: true, deps: ['creative'], outputs: [] },
  { id: 'build-scaffold', deps: ['creative'], outputs: ['.portfolio/scaffold.json'] }, // a marker written by the build skill; tuning source files later must not make this step stale
  { id: 'github-snapshot', deps: ['intake'], outputs: ['data/github.snapshot.json'] },
  // Procedural provider only: renders the static-hero poster and ending frames from the WebGL scene (zero credits).
  { id: 'hero-capture', deps: ['build-scaffold'], outputs: ['.portfolio/raw/hero-capture'] },
  { id: 'assets-portrait', deps: ['intake'], outputs: ['public/media/portrait'] },
  // The three assets-* steps are paid ONLY under the higgsfield provider. Under file-drop or blender they are
  // free manual steps (the user supplies the files); under procedural they are skipped. See `provider` below.
  { id: 'assets-frame', paid: true, deps: ['approval-a'], outputs: ['.portfolio/raw/start-frame'] },
  { id: 'assets-video', paid: true, deps: ['approval-a'], soft: ['assets-frame'], outputs: ['.portfolio/raw/video'] },
  { id: 'assets-stills', paid: true, deps: ['approval-a'], soft: ['assets-video'], outputs: ['.portfolio/raw/stills'] },
  { id: 'assets-process', soft: ['assets-frame', 'assets-video', 'assets-stills', 'assets-portrait', 'hero-capture'], deps: ['intake'], outputs: ['.portfolio/asset-manifest.json'] },
  { id: 'build-wire', deps: ['build-scaffold', 'assets-process', 'github-snapshot'], outputs: ['src/app/page.tsx', 'out/index.html'] },
  { id: 'qa-static', deps: ['build-wire'], outputs: ['.portfolio/qa/static.json'] },
  { id: 'qa-browser', deps: ['qa-static'], outputs: ['.portfolio/qa/browser.json'] },
  { id: 'approval-b', gate: true, deps: ['qa-browser'], outputs: [] },
  { id: 'handoff', deps: ['approval-b'], outputs: ['DEPLOY-HANDOFF.md', '.portfolio/qa-report.md'] },
];
const BY_ID = Object.fromEntries(STEPS.map(s => [s.id, s]));
const SETTLED = new Set(['done', 'skipped', 'blocked']);

// Hero providers. procedural is the default and costs nothing; every other provider is optional.
//   procedural  WebGL scene built in code, captured for the static hero (no external tools, no credits)
//   file-drop   the user generates the image/clip in a web tool (e.g. Google Flow) and drops the files in
//   blender     a Blender render (frame sequence or mp4) supplied by the user
//   higgsfield  generation through the Higgsfield connector, under the credit ledger
const PROVIDERS = {
  procedural: ['assets-frame', 'assets-video', 'assets-stills'],
  'file-drop': ['assets-stills', 'hero-capture'],
  blender: ['assets-frame', 'assets-stills', 'hero-capture'],
  higgsfield: ['hero-capture'],
};
// Switching provider skips every step the new provider does not use, whatever its status (a failed or
// done clip step must not dead-end the run after falling back to procedural). A step that had real
// progress keeps it in `prev`, so switching back restores it (verify then re-checks its outputs)
// instead of re-running it, which for a paid step would mean paying twice.
// Returns the ids whose status changed, so the caller can cascade staleness downstream.
function applyProvider(state, provider) {
  if (!PROVIDERS[provider]) die(`unknown provider "${provider}". Providers: ${Object.keys(PROVIDERS).join(', ')}`, 2);
  const before = Object.fromEntries(STEPS.map(s => [s.id, state.steps[s.id].status]));
  for (const s of STEPS) { // undo skips made by an earlier provider choice
    const st = state.steps[s.id];
    if (isProviderSkip(st)) state.steps[s.id] = st.prev ? { ...st.prev } : { status: 'pending', attempts: st.attempts || 0 };
  }
  state.meta.heroProvider = provider;
  for (const id of PROVIDERS[provider]) {
    const st = state.steps[id];
    const prev = st.status === 'pending' || st.status === 'stale' ? undefined : { ...st };
    state.steps[id] = { status: 'skipped', reason: `provider ${provider}`, finishedAt: now(), attempts: st.attempts || 0, ...(prev ? { prev } : {}) };
  }
  return STEPS.map(s => s.id).filter(id => state.steps[id].status !== before[id]);
}
// Steps the current provider does not use must stay skipped. invalidate never resets them, and this
// heals any state written by an older version of this script that left one pending or stale.
function healProviderSkips(state) {
  const p = providerOf(state);
  let any = false;
  for (const id of PROVIDERS[p]) {
    const st = state.steps[id];
    if (st.status === 'pending' || st.status === 'stale') { state.steps[id] = { status: 'skipped', reason: `provider ${p}`, finishedAt: now(), attempts: st.attempts || 0 }; any = true; }
  }
  return any;
}
// Mark settled steps downstream of `ids` stale (provider skips excepted). Returns the ids it changed.
function cascadeStale(state, ids, why) {
  const staled = [];
  for (const id of ids) for (const d of downstream(id)) {
    const st = state.steps[d];
    if (['done', 'skipped', 'blocked', 'failed'].includes(st.status) && !isProviderSkip(st)) { st.status = 'stale'; st.reason = why(id); staled.push(d); }
  }
  return staled;
}
const isProviderSkip = st => st.status === 'skipped' && String(st.reason || '').startsWith('provider ');
const providerOf = state => state.meta.heroProvider || 'procedural';
// Only the higgsfield provider spends credits, so only it needs the ledger, cap and bound tools.
const isPaid = (state, step) => !!step.paid && providerOf(state) === 'higgsfield';
const GITIGNORE = ['.portfolio/inbox/', '.portfolio/raw/', '.portfolio/review/', 'node_modules/', '.next/', 'out/', '*.tmp-*'];

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
const stepArg = args._[1];
const root = rootFrom(args);
const stateFile = path.join(root, '.portfolio', 'run-state.json');

function load() { return readJSON(stateFile); }
function save(state) { state.updatedAt = now(); writeJSONAtomic(stateFile, state); }
function requireStep(id) { if (!BY_ID[id]) die(`unknown step "${id}". Steps: ${STEPS.map(s => s.id).join(', ')}`, 2); return BY_ID[id]; }

function outputsHash(step) {
  const parts = [];
  for (const rel of step.outputs) {
    const h = pathHash(path.join(root, rel));
    if (h === null) return null;
    parts.push(rel + '=' + h);
  }
  return sha256(parts.join('\n'));
}
function missingOutputs(step) {
  return step.outputs.filter(rel => pathHash(path.join(root, rel)) === null);
}
function inputsHash(state, step) {
  const ids = [...(step.deps || []), ...(step.soft || [])];
  const parts = ids.map(id => {
    const s = state.steps[id];
    // A skipped/blocked soft dep contributes its status, so a later "done" changes the hash.
    if (s.status !== 'done') return `${id}:${s.status}`;
    return `${id}:${outputsHash(BY_ID[id]) ?? 'missing'}`;
  });
  if (step.id === 'approval-a') parts.push('plan:' + (planHash(root) ?? 'none'));
  return sha256(parts.join('\n'));
}
function downstream(id) {
  const result = new Set();
  const visit = (x) => {
    for (const s of STEPS) {
      if ((s.deps || []).includes(x) || (s.soft || []).includes(x)) {
        if (!result.has(s.id)) { result.add(s.id); visit(s.id); }
      }
    }
  };
  visit(id);
  return [...result];
}
function depsReady(state, step) {
  const hard = (step.deps || []).every(d => state.steps[d].status === 'done');
  const soft = (step.soft || []).every(d => SETTLED.has(state.steps[d].status));
  return hard && soft;
}
function capInfo() {
  const ledger = readLedger(root);
  const cap = [...ledger].reverse().find(r => r.t === 'cap');
  if (!cap) return { ok: false, reason: 'no cap set (run ledger.mjs set-cap at Approval A)' };
  if (cap.planHash !== planHash(root)) return { ok: false, reason: 'generation plan changed since the cap was approved' };
  if (ledger.some(r => r.t === 'halt' && !ledger.some(c => c.t === 'clear-halt' && c.at > r.at))) return { ok: false, reason: 'ledger is HALTED' };
  return { ok: true, cap: cap.cap };
}
function paidGuard(state) {
  const a = state.steps['approval-a'];
  if (a.status !== 'done') return 'approval-a is not done';
  const c = capInfo();
  if (!c.ok) return c.reason;
  const hf = state.meta.higgsfield;
  if (!hf || !hf.connected) return 'Higgsfield is not connected (meta.higgsfield.connected is false)';
  const t = hf.tools || {};
  if (!t.balance || !t.generate_image || !t.generate_video) return 'Higgsfield tool roles balance/generate_image/generate_video are not bound';
  return null;
}
function summary(state) {
  const counts = {};
  for (const s of STEPS) counts[state.steps[s.id].status] = (counts[state.steps[s.id].status] || 0) + 1;
  const ledger = readLedger(root);
  const cap = [...ledger].reverse().find(r => r.t === 'cap');
  const spent = ledger.filter(r => r.t === 'settle').reduce((a, r) => a + Math.max(0, r.charge || 0), 0);
  return { counts, done: counts.done || 0, total: STEPS.length, credits: { spent, cap: cap ? cap.cap : null } };
}
// A step whose HARD dependency was skipped or blocked can never run: settle it as blocked so soft
// dependents downstream are not deadlocked. Invalidating the upstream step resets these to pending.
function propagateBlocks(state) {
  let changed = true, any = false;
  while (changed) {
    changed = false;
    for (const s of STEPS) {
      const st = state.steps[s.id];
      if (st.status !== 'pending' && st.status !== 'stale') continue;
      const dead = (s.deps || []).find(d => ['skipped', 'blocked'].includes(state.steps[d].status));
      if (dead) { Object.assign(st, { status: 'blocked', reason: `upstream ${dead} is ${state.steps[dead].status}`, inputsHash: inputsHash(state, s) }); changed = any = true; }
    }
  }
  return any;
}
function nextStep(state) {
  const healed = healProviderSkips(state);
  if (propagateBlocks(state) || healed) save(state);
  const running = STEPS.find(s => state.steps[s.id].status === 'running');
  if (running) return { step: running.id, resume: true, paid: isPaid(state, running), gate: !!running.gate };
  for (const s of STEPS) {
    const st = state.steps[s.id].status;
    if ((st === 'pending' || st === 'stale') && depsReady(state, s)) return { step: s.id, resume: false, paid: isPaid(state, s), gate: !!s.gate };
  }
  return null;
}

switch (cmd) {
  case 'init': {
    if (fs.existsSync(stateFile)) { out({ ok: true, note: 'run-state already exists; nothing changed' }); break; }
    const state = { version: 1, createdAt: now(), updatedAt: now(), meta: { heroProvider: 'procedural', higgsfield: { connected: false } }, steps: {} };
    for (const s of STEPS) state.steps[s.id] = { status: 'pending' };
    applyProvider(state, 'procedural'); // the default: free, no external tools
    for (const d of ['inbox', 'raw', 'review', 'qa', 'prompts']) fs.mkdirSync(path.join(root, '.portfolio', d), { recursive: true });
    save(state);
    const gi = path.join(root, '.gitignore');
    const existing = fs.existsSync(gi) ? fs.readFileSync(gi, 'utf8') : '';
    const add = GITIGNORE.filter(l => !existing.split(/\r?\n/).includes(l));
    if (add.length) fs.writeFileSync(gi, existing + (existing && !existing.endsWith('\n') ? '\n' : '') + add.join('\n') + '\n');
    if (!fs.existsSync(path.join(root, '.git'))) spawnSync('git', ['init', '-q'], { cwd: root });
    out({ ok: true, stateFile });
    break;
  }
  case 'status': {
    const state = load();
    const rows = STEPS.map(s => {
      const st = state.steps[s.id];
      return `${st.status.padEnd(8)} ${s.id}${isPaid(state, s) ? ' [paid]' : ''}${s.gate ? ' [gate]' : ''}${st.reason ? '  - ' + st.reason : ''}`;
    });
    const sum = summary(state);
    const n = nextStep(state);
    out(rows.join('\n'));
    out(`\n${sum.done}/${sum.total} done. Credits spent ${sum.credits.spent}${sum.credits.cap !== null ? ' of cap ' + sum.credits.cap : ' (no cap yet)'}. Next: ${n ? n.step + (n.resume ? ' (resume after interruption)' : '') : 'none runnable'}`);
    break;
  }
  case 'next': {
    const state = load();
    const n = nextStep(state);
    if (!n) {
      const waiting = STEPS.filter(s => ['blocked', 'failed', 'pending', 'stale'].includes(state.steps[s.id].status))
        .map(s => ({ step: s.id, status: state.steps[s.id].status, reason: state.steps[s.id].reason || null }));
      if (waiting.length === 0 || STEPS.every(s => SETTLED.has(state.steps[s.id].status))) { out({ complete: true }); break; }
      out({ complete: false, runnable: null, waiting });
      process.exit(5);
    }
    if (n.paid && !n.resume) { // n.paid is true only under the higgsfield provider
      const g = paidGuard(state); if (g) { out({ ...n, blockedBy: g }); process.exit(3); } }
    out(n);
    break;
  }
  case 'start': {
    const step = requireStep(stepArg);
    const state = load();
    const st = state.steps[step.id];
    if (!depsReady(state, step)) die(`dependencies of ${step.id} are not ready`, 4);
    if (isPaid(state, step)) { const g = paidGuard(state); if (g) die(`paid step refused: ${g}`, 3); }
    if (st.status === 'done') die(`${step.id} is already done; use invalidate to redo it`, 4);
    Object.assign(st, { status: 'running', startedAt: now(), reason: undefined, attempts: (st.attempts || 0) + 1 });
    save(state);
    out({ ok: true, step: step.id, attempt: st.attempts });
    break;
  }
  case 'done': {
    const step = requireStep(stepArg);
    const state = load();
    if (!depsReady(state, step)) die(`dependencies of ${step.id} are not ready`, 4);
    const missing = missingOutputs(step);
    if (missing.length) die(`cannot mark ${step.id} done; missing or empty outputs: ${missing.join(', ')}`, 4);
    if (step.id === 'approval-a') { const c = capInfo(); if (!c.ok) die(`approval-a needs a valid cap: ${c.reason}`, 3); }
    const st = state.steps[step.id];
    Object.assign(st, { status: 'done', finishedAt: now(), outputsHash: outputsHash(step), inputsHash: inputsHash(state, step), reason: args.note || undefined });
    save(state);
    out({ ok: true, step: step.id });
    break;
  }
  case 'skip':
  case 'block':
  case 'fail': {
    const step = requireStep(stepArg);
    if (!args.reason) die('--reason is required', 2);
    if (cmd === 'skip' && step.gate) die('gates cannot be skipped', 4);
    const state = load();
    const status = { skip: 'skipped', block: 'blocked', fail: 'failed' }[cmd];
    Object.assign(state.steps[step.id], { status, reason: String(args.reason), finishedAt: now(), inputsHash: inputsHash(state, step) });
    save(state);
    out({ ok: true, step: step.id, status });
    break;
  }
  case 'invalidate': {
    const step = requireStep(stepArg);
    const state = load();
    // Steps skipped by the hero provider stay skipped: the provider decides them, not the rerun.
    const all = [step.id, ...downstream(step.id)];
    const kept = all.filter(id => isProviderSkip(state.steps[id]));
    const ids = all.filter(id => !kept.includes(id));
    for (const id of ids) {
      const st = state.steps[id];
      if (st.status !== 'pending') state.steps[id] = { status: 'pending', attempts: st.attempts || 0, reason: id === step.id ? 'invalidated' : `invalidated via ${step.id}` };
    }
    save(state);
    out({ ok: true, reset: ids, keptSkippedByProvider: kept });
    break;
  }
  case 'verify': {
    const state = load();
    healProviderSkips(state);
    const staled = [];
    for (const s of STEPS) {
      const st = state.steps[s.id];
      if (st.status === 'done') {
        const missing = missingOutputs(s);
        const why = missing.length ? `outputs missing: ${missing.join(', ')}`
          : outputsHash(s) !== st.outputsHash ? 'outputs changed'
          : inputsHash(state, s) !== st.inputsHash ? 'inputs changed' : null;
        if (why) { st.status = 'stale'; st.reason = why; staled.push(s.id); }
      } else if (isProviderSkip(st)) {
        continue; // skipped by the hero provider choice: never stale, only `provider` restores it
      } else if (st.status === 'skipped' || st.status === 'blocked') {
        if (st.inputsHash && inputsHash(state, s) !== st.inputsHash) { st.status = 'stale'; st.reason = 'inputs changed'; staled.push(s.id); }
      }
    }
    staled.push(...cascadeStale(state, [...staled], id => `upstream ${id} changed`));
    save(state);
    out({ ok: true, stale: [...new Set(staled)] });
    break;
  }
  case 'provider': {
    // runstate.mjs provider <procedural|file-drop|blender|higgsfield> : choose where the hero comes from.
    if (!stepArg) { out({ provider: providerOf(load()), options: Object.keys(PROVIDERS) }); break; }
    const state = load();
    const changed = applyProvider(state, stepArg);
    // Downstream work built on the old provider's steps is stale now; mark it so the loop reruns it.
    const staled = cascadeStale(state, changed, id => `provider changed (${id})`);
    save(state);
    out({ ok: true, provider: stepArg, skippedSteps: PROVIDERS[stepArg], changed, stale: [...new Set(staled)], paid: stepArg === 'higgsfield', note: stepArg === 'higgsfield' ? 'credit ledger, cap and bound Higgsfield tools are now required for the assets-* steps' : 'no credits are spent under this provider' });
    break;
  }
  case 'meta-set': {
    const key = stepArg;
    const raw = args._[2];
    if (!key || raw === undefined) die('usage: meta-set <key> <json>', 2);
    let value;
    try { value = JSON.parse(raw); } catch { die('value must be JSON', 2); }
    const state = load();
    state.meta[key] = value;
    save(state);
    out({ ok: true, key });
    break;
  }
  case 'meta-get': {
    const state = load();
    out(stepArg ? state.meta[stepArg] ?? null : state.meta);
    break;
  }
  default:
    die('usage: runstate.mjs <init|status|next|start|done|skip|block|fail|invalidate|verify|provider|meta-set|meta-get> [step] --root <site> [--reason text] [--note text]', 2);
}
