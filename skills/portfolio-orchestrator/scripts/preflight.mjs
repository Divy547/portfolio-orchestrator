#!/usr/bin/env node
// Local toolchain check. Never installs anything. Writes .portfolio/preflight.json (merging Higgsfield meta if present).
import path from 'node:path';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';
import { parseArgs, rootFrom, writeJSONAtomic, readJSON, now, out } from './lib.mjs';

const args = parseArgs(process.argv.slice(2));
const root = rootFrom(args);
const win = process.platform === 'win32';

function run(cmd, a) {
  const r = spawnSync(cmd, a, { encoding: 'utf8', shell: win });
  return r.status === 0 ? (r.stdout || r.stderr || '').trim() : null;
}

const nodeMajor = Number(process.versions.node.split('.')[0]);
const ffmpegV = run('ffmpeg', ['-hide_banner', '-version']);
const encoders = ffmpegV ? run('ffmpeg', ['-hide_banner', '-encoders']) || '' : '';
const checks = {
  node: { ok: nodeMajor >= 20, found: process.versions.node, need: '>=20' },
  npm: { ok: !!run('npm', ['--version']), found: run('npm', ['--version']) },
  git: { ok: !!run('git', ['--version']), found: run('git', ['--version']) },
  ffmpeg: { ok: !!ffmpegV, found: ffmpegV ? ffmpegV.split('\n')[0] : null },
  ffprobe: { ok: !!run('ffprobe', ['-hide_banner', '-version']) },
  ffmpegAvif: { ok: /libaom-av1|libsvtav1/.test(encoders), note: 'optional: AVIF variants are skipped without it' },
  ffmpegWebp: { ok: /libwebp/.test(encoders), note: 'optional: WebP variants are skipped without it' },
  pathWithoutSpaces: { ok: !/\s/.test(root), found: root, note: 'spaces in the project path break some npm and ffmpeg tooling' },
};
const install = {
  ffmpeg: win ? 'winget install --id Gyan.FFmpeg -e' : process.platform === 'darwin' ? 'brew install ffmpeg' : 'sudo apt-get install ffmpeg',
  node: win ? 'winget install OpenJS.NodeJS.LTS' : process.platform === 'darwin' ? 'brew install node' : 'see nodejs.org',
  git: win ? 'winget install Git.Git' : process.platform === 'darwin' ? 'xcode-select --install' : 'sudo apt-get install git',
};
const required = ['node', 'npm', 'git', 'ffmpeg', 'ffprobe', 'pathWithoutSpaces'];
const missing = required.filter(k => !checks[k].ok);

const file = path.join(root, '.portfolio', 'preflight.json');
const prev = fs.existsSync(file) ? readJSON(file) : {};
const result = { version: 1, at: now(), platform: process.platform, checks, missing, install: Object.fromEntries(missing.filter(k => install[k]).map(k => [k, install[k]])), ok: missing.length === 0 };
writeJSONAtomic(file, { ...prev, ...result });
out(result);
process.exit(result.ok ? 0 : 1);
