// Shared helpers for the orchestrator scripts. Zero dependencies.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export function parseArgs(argv) {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (next === undefined || next.startsWith('--')) args[key] = true;
      else { args[key] = next; i++; }
    } else args._.push(a);
  }
  return args;
}

export function rootFrom(args) {
  const root = path.resolve(args.root || process.cwd());
  if (!fs.existsSync(root)) die(`root does not exist: ${root}`, 2);
  return root;
}

export function die(msg, code = 1) {
  process.stderr.write(`ERROR: ${msg}\n`);
  process.exit(code);
}

export function readJSON(file, fallback) {
  if (!fs.existsSync(file)) {
    if (fallback !== undefined) return fallback;
    die(`missing file: ${file}`);
  }
  try { return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')); }
  catch (e) { die(`invalid JSON in ${file}: ${e.message}`); }
}

export function writeJSONAtomic(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = `${file}.tmp-${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2) + '\n', 'utf8');
  fs.renameSync(tmp, file);
}

export function appendLine(file, obj) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.appendFileSync(file, JSON.stringify(obj) + '\n', 'utf8');
}

export function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

export function fileHash(file) {
  return sha256(fs.readFileSync(file));
}

// Hash a file or a directory (recursive, sorted, path-aware). Returns null if missing or empty dir.
export function pathHash(abs) {
  if (!fs.existsSync(abs)) return null;
  const st = fs.statSync(abs);
  if (st.isFile()) return fileHash(abs);
  const entries = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, name);
      const s = fs.statSync(p);
      if (s.isDirectory()) walk(p);
      else entries.push(path.relative(abs, p).split(path.sep).join('/') + ':' + fileHash(p));
    }
  };
  walk(abs);
  if (entries.length === 0) return null;
  return sha256(entries.join('\n'));
}

export function now() { return new Date().toISOString(); }

export function readLedger(root) {
  const file = path.join(root, '.portfolio', 'credits.ledger.jsonl');
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean).map((l, i) => {
    try { return JSON.parse(l); } catch { die(`corrupt ledger line ${i + 1}`); }
  });
}

export function planHash(root) {
  const file = path.join(root, '.portfolio', 'generation-plan.json');
  if (!fs.existsSync(file)) return null;
  const plan = readJSON(file);
  return sha256(JSON.stringify(plan));
}

export function out(obj) {
  process.stdout.write((typeof obj === 'string' ? obj : JSON.stringify(obj, null, 2)) + '\n');
}
