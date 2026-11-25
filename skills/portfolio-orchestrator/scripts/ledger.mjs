#!/usr/bin/env node
// Append-only credit ledger with a hard cap and double-spend guards.
// Exit codes: 0 ok, 2 usage, 3 budget/halt refusal, 4 duplicate/attempt refusal.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { parseArgs, rootFrom, die, readJSON, appendLine, fileHash, sha256, now, readLedger, planHash, out } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
const root = rootFrom(args);
const ledgerFile = path.join(root, '.portfolio', 'credits.ledger.jsonl');
const planFile = path.join(root, '.portfolio', 'generation-plan.json');

const num = (v, name) => {
  const n = Number(v);
  if (v === undefined || v === true || !Number.isFinite(n)) die(`--${name} must be a number`, 2);
  return n;
};

function state() {
  const L = readLedger(root);
  const cap = [...L].reverse().find(r => r.t === 'cap') || null;
  const intents = L.filter(r => r.t === 'intent');
  const settles = new Map(L.filter(r => r.t === 'settle').map(r => [r.intent, r]));
  const submits = new Map(L.filter(r => r.t === 'submitted').map(r => [r.intent, r]));
  const lastHalt = [...L].reverse().find(r => r.t === 'halt');
  const lastClear = [...L].reverse().find(r => r.t === 'clear-halt');
  const halted = !!lastHalt && (!lastClear || lastClear.at < lastHalt.at);
  const spent = [...settles.values()].reduce((a, r) => a + Math.max(0, r.charge || 0), 0);
  const unresolved = intents.filter(i => !settles.has(i.id)).map(i => ({ ...i, job: submits.get(i.id)?.job ?? null }));
  const reserved = unresolved.reduce((a, i) => a + i.quote, 0);
  return { L, cap, intents, settles, submits, halted, haltReason: halted ? lastHalt.reason : null, spent, unresolved, reserved };
}

function plan() { return readJSON(planFile); }

function capValid(s) {
  if (!s.cap) return 'no cap set';
  if (s.cap.planHash !== planHash(root)) return 'generation plan changed since the cap was approved; re-run Approval A';
  return null;
}

switch (cmd) {
  case 'set-cap': {
    const p = plan();
    if (!Array.isArray(p.assets)) die('plan.assets must be an array (empty for a no-video build)', 2);
    let quoteTotal = 0, reserve = 0;
    for (const a of p.assets) {
      if (!a.id || typeof a.quote !== 'number' || a.quote < 0) die(`asset ${a.id || '?'} needs a numeric quote`, 2);
      if (!['cost-preview', 'catalog'].includes(a.quoteSource)) die(`asset ${a.id} needs quoteSource cost-preview|catalog`, 2);
      quoteTotal += a.quote;
      reserve += a.quote * (a.rerolls || 0);
    }
    const computed = Math.ceil(quoteTotal + reserve);
    const cap = args.cap !== undefined ? num(args.cap, 'cap') : computed;
    if (cap < quoteTotal) die(`cap ${cap} is below the plan total ${quoteTotal}`, 3);
    const rec = { t: 'cap', at: now(), cap, quoteTotal, reserve, planHash: planHash(root), approvedBy: 'user' };
    appendLine(ledgerFile, rec);
    out({ ok: true, ...rec });
    break;
  }
  case 'intent': {
    const s = state();
    if (s.halted) die(`ledger is HALTED: ${s.haltReason}`, 3);
    const bad = capValid(s); if (bad) die(bad, 3);
    const assetId = args.asset; if (!assetId || assetId === true) die('--asset is required', 2);
    const balance = num(args.balance, 'balance');
    const asset = plan().assets.find(a => a.id === assetId);
    if (!asset) die(`asset ${assetId} is not in the generation plan`, 2);
    if (s.unresolved.length) die(`unresolved intent(s) exist: ${s.unresolved.map(u => u.id).join(', ')}. Resolve them first.`, 4);
    // An intent settled with --never-submitted (crash before the call went out, balance unchanged) is not an attempt.
    const prior = s.intents.filter(i => i.asset === assetId && !s.settles.get(i.id)?.neverSubmitted);
    const maxAttempts = 1 + (asset.rerolls || 0);
    if (prior.length >= maxAttempts) die(`asset ${assetId} used all ${maxAttempts} allowed attempt(s)`, 4);
    const okBefore = prior.find(i => s.settles.get(i.id)?.status === 'ok');
    if (okBefore && !args.reroll) die(`asset ${assetId} already generated successfully (${okBefore.id}); pass --reroll only for a failed hard check`, 4);
    if (args.reroll && (!args.reason || args.reason === true)) die('--reroll requires --reason naming the failed hard check', 2);
    if (s.spent + s.reserved + asset.quote > s.cap.cap) die(`cap refusal: spent ${s.spent} + reserved ${s.reserved} + quote ${asset.quote} > cap ${s.cap.cap}`, 3);
    if (balance < asset.quote) die(`balance ${balance} is below quote ${asset.quote}`, 3);
    let prompt = asset.prompt;
    if (args['prompt-file'] && args['prompt-file'] !== true) prompt = fs.readFileSync(path.resolve(root, args['prompt-file']), 'utf8');
    const promptHash = sha256(JSON.stringify({ prompt, model: asset.model, params: asset.params || {} }));
    const id = `int-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
    const rec = { t: 'intent', id, at: now(), asset: assetId, step: asset.step, attempt: prior.length + 1, quote: asset.quote, balanceBefore: balance, promptHash, promptFile: args['prompt-file'] || null, reroll: !!args.reroll, reason: args.reason || null };
    appendLine(ledgerFile, rec);
    out({ ok: true, intent: id, attempt: rec.attempt, remainingAfterQuote: s.cap.cap - s.spent - s.reserved - asset.quote });
    break;
  }
  case 'submitted': {
    const s = state();
    const id = args.intent; const job = args.job;
    if (!id || !job || id === true || job === true) die('--intent and --job are required', 2);
    if (!s.intents.find(i => i.id === id)) die(`unknown intent ${id}`, 2);
    if (s.settles.has(id)) die(`intent ${id} is already settled`, 4);
    if (s.submits.has(id)) die(`intent ${id} already has job ${s.submits.get(id).job}`, 4);
    appendLine(ledgerFile, { t: 'submitted', intent: id, job: String(job), at: now() });
    out({ ok: true });
    break;
  }
  case 'settle': {
    const s = state();
    const id = args.intent;
    const intent = s.intents.find(i => i.id === id);
    if (!intent) die(`unknown intent ${id}`, 2);
    if (s.settles.has(id)) die(`intent ${id} is already settled`, 4);
    const status = args.status;
    if (!['ok', 'failed', 'flagged'].includes(status)) die('--status must be ok|failed|flagged', 2);
    const after = num(args['balance-after'], 'balance-after');
    const charge = Math.round((intent.balanceBefore - after) * 100) / 100;
    let file = null, fileSha = null;
    if (args.file && args.file !== true) {
      const abs = path.resolve(root, args.file);
      if (!fs.existsSync(abs)) die(`--file not found: ${abs}`, 2);
      file = path.relative(root, abs).split(path.sep).join('/'); fileSha = fileHash(abs);
    }
    if (status === 'ok' && !file) die('settle --status ok requires --file (the downloaded result)', 2);
    const neverSubmitted = args['never-submitted'] === true;
    if (neverSubmitted) {
      if (status !== 'failed') die('--never-submitted needs --status failed', 2);
      if (s.submits.has(id)) die(`intent ${id} has job ${s.submits.get(id).job}: it was submitted`, 4);
      if (Math.abs(charge) > 0.01) die(`the balance moved by ${charge} since the intent: treat it as submitted and ask the user`, 4);
    }
    appendLine(ledgerFile, { t: 'settle', intent: id, at: now(), status, balanceAfter: after, charge, quote: intent.quote, file, fileSha, note: args.note || null, ...(neverSubmitted ? { neverSubmitted: true } : {}) });
    const over = charge > intent.quote * 1.1 && charge - intent.quote > 0.01;
    if (over) {
      appendLine(ledgerFile, { t: 'halt', at: now(), reason: `charge ${charge} exceeded quote ${intent.quote} by more than 10% on ${intent.asset}` });
      out({ ok: false, halted: true, charge, quote: intent.quote });
      process.exit(3);
    }
    out({ ok: true, charge, spentTotal: s.spent + Math.max(0, charge) });
    break;
  }
  case 'unresolved': {
    const s = state();
    out(s.unresolved.map(u => ({ intent: u.id, asset: u.asset, step: u.step, at: u.at, quote: u.quote, balanceBefore: u.balanceBefore, job: u.job })));
    break;
  }
  case 'clear-halt': {
    if (!args.note || args.note === true) die('--note is required (record the user\'s decision in their words)', 2);
    appendLine(ledgerFile, { t: 'clear-halt', at: now(), note: args.note });
    out({ ok: true });
    break;
  }
  case 'summary': {
    const s = state();
    const perAsset = {};
    for (const i of s.intents) {
      const st = s.settles.get(i.id);
      (perAsset[i.asset] ||= []).push({ attempt: i.attempt, status: st ? st.status : 'unresolved', charge: st ? st.charge : null, quote: i.quote });
    }
    out({ cap: s.cap ? s.cap.cap : null, capValid: !capValid(s), spent: s.spent, reserved: s.reserved, remaining: s.cap ? s.cap.cap - s.spent - s.reserved : null, halted: s.halted, haltReason: s.haltReason, assets: perAsset });
    break;
  }
  default:
    die('usage: ledger.mjs <set-cap|intent|submitted|settle|unresolved|clear-halt|summary> --root <site> [...]', 2);
}
