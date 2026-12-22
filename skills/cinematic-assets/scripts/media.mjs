#!/usr/bin/env node
// Zero-credit media pipeline (ffmpeg/ffprobe). Never generates content; never sends files anywhere.
// Usage: node media.mjs <inspect|frame|sequence|scrub|hero-still|still|portrait|recording|manifest> --root <site> [...]
// Provenance rule: this script never removes, crops, blurs or paints over a watermark. A clip with a visible
// mark is rejected (see references/providers.md), not processed.
// Lists are comma-separated: --in a.mp4,b.mp4  --widths 960,1920
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseArgs, rootFrom, die, writeJSONAtomic, readJSON, fileHash, now, out } from '../../portfolio-orchestrator/scripts/lib.mjs';

const args = parseArgs(process.argv.slice(2));
const cmd = args._[0];
const root = rootFrom(args);
const PUB = path.join(root, 'public');
const REVIEW = path.join(root, '.portfolio', 'review');
const IMG_RE = /^(.*)-(\d+)\.(avif|webp|jpg)$/;
const HERO_FILES = /^(hero-\d+\.mp4|(poster|ending)-\d+\.(avif|webp|jpg))$/;

// ---------- ffmpeg helpers ----------
function run(bin, a, opts = {}) {
  const r = spawnSync(bin, a, { encoding: 'utf8', maxBuffer: 1 << 28, ...opts });
  if (r.error) die(`${bin} not found on PATH. Install it (see preflight.json "install") and open a new terminal.`);
  if (r.status !== 0) die(`${bin} failed (${a.slice(0, 6).join(' ')} ...):\n${(r.stderr || '').slice(-3000)}`);
  return (r.stderr || '') + (r.stdout || '');
}
const ff = (a, opts) => run('ffmpeg', ['-hide_banner', '-y', '-loglevel', 'info', ...a], opts);
function probe(file) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=codec_type,width,height,r_frame_rate:format=duration', '-of', 'json', file], { encoding: 'utf8' });
  if (r.error) die('ffprobe not found on PATH');
  if (r.status !== 0) die(`ffprobe failed on ${file}: ${r.stderr}`);
  const j = JSON.parse(r.stdout);
  const v = (j.streams || []).find(s => s.codec_type === 'video') || {};
  const [num, den] = String(v.r_frame_rate || '24/1').split('/').map(Number);
  return { width: v.width, height: v.height, fps: den ? num / den : 24, duration: Number(j.format?.duration) || 0, hasAudio: (j.streams || []).some(s => s.codec_type === 'audio') };
}
let _enc = null;
function enc() {
  if (_enc) return _enc;
  const list = run('ffmpeg', ['-hide_banner', '-encoders']);
  _enc = { webp: /\blibwebp\b/.test(list), aom: /\blibaom-av1\b/.test(list), svt: /\blibsvtav1\b/.test(list) };
  return _enc;
}
const list = v => (v && v !== true ? String(v).split(',').map(s => s.trim()).filter(Boolean) : []);
const abs = p => path.resolve(root, p);
const mkdir = d => fs.mkdirSync(d, { recursive: true });
const pubUrl = file => '/' + path.relative(PUB, file).split(path.sep).join('/');

// ---------- image sets ----------
// Writes <baseAbs>-<w>.<fmt> for each width and format. Crop + Lanczos resize only; metadata stripped.
function imageSet(src, baseAbs, widths, q, crop) {
  mkdir(path.dirname(baseAbs));
  const info = probe(src);
  const srcW = crop ? Number(crop.split(':')[0]) : info.width;
  const ws = [...new Set(widths.map(w => Math.min(w, srcW)))].sort((a, b) => a - b);
  const formats = ['jpg'];
  if (enc().webp) formats.push('webp');
  if (enc().aom || enc().svt) formats.push('avif');
  const files = [];
  for (const w of ws) {
    const vf = [crop ? `crop=${crop}` : null, `scale=${w}:-2:flags=lanczos`].filter(Boolean).join(',');
    for (const fmt of formats) {
      const dst = `${baseAbs}-${w}.${fmt}`;
      const codec = fmt === 'jpg' ? ['-q:v', String(q.jpg)]
        : fmt === 'webp' ? ['-c:v', 'libwebp', '-quality', String(q.webp)]
        : enc().aom ? ['-c:v', 'libaom-av1', '-still-picture', '1', '-crf', String(q.avif), '-b:v', '0', '-pix_fmt', 'yuv420p']
        : ['-c:v', 'libsvtav1', '-crf', String(q.avif), '-pix_fmt', 'yuv420p'];
      ff(['-i', src, '-vf', vf, '-map_metadata', '-1', '-frames:v', '1', '-update', '1', ...codec, dst]);
      files.push(dst);
    }
  }
  const largest = probe(`${baseAbs}-${ws[ws.length - 1]}.jpg`);
  return { base: pubUrl(baseAbs), widths: ws, formats, width: largest.width, height: largest.height, files };
}
const PHOTO_Q = { jpg: 3, webp: 82, avif: 32 };
const UI_Q = { jpg: 2, webp: 90, avif: 26 };
const PORTRAIT_Q = { jpg: 2, webp: 92, avif: 22 };

// ---------- commands ----------
function inspect() {
  const input = abs(args.in || die('--in required', 2));
  const name = path.basename(input, path.extname(input));
  const dir = path.join(REVIEW, `inspect-${name}`); mkdir(dir);
  const p = probe(input);
  ff(['-ss', '0', '-i', input, '-frames:v', '1', '-q:v', '2', '-update', '1', path.join(dir, 'start.jpg')]);
  ff(['-ss', String(p.duration / 2), '-i', input, '-frames:v', '1', '-q:v', '2', '-update', '1', path.join(dir, 'mid.jpg')]);
  ff(['-sseof', '-0.1', '-i', input, '-frames:v', '1', '-q:v', '2', '-update', '1', path.join(dir, 'end.jpg')]);
  // Motion curve: frame-to-frame difference brightness. Written to a relative file (cwd = dir) to avoid drive-letter escaping.
  ff(['-i', input, '-vf', 'tblend=all_mode=difference,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=motion.txt', '-f', 'null', '-'], { cwd: dir });
  // Watermark review: the four corners of the middle frame, enlarged 3x. A human looks at this sheet.
  const cw = Math.round(p.width * 0.22), ch = Math.round(p.height * 0.16);
  const corner = (x, y) => `crop=${cw}:${ch}:${x}:${y},scale=${cw * 3}:${ch * 3}:flags=neighbor`;
  ff(['-i', path.join(dir, 'mid.jpg'), '-filter_complex',
    `[0:v]split=4[a][b][c][e];[a]${corner(0, 0)}[tl];[b]${corner(p.width - cw, 0)}[tr];[c]${corner(0, p.height - ch)}[bl];[e]${corner(p.width - cw, p.height - ch)}[br];[tl][tr]hstack[top];[bl][br]hstack[bot];[top][bot]vstack`,
    '-frames:v', '1', '-update', '1', path.join(dir, 'watermark-corners.png')]);
  const lines = fs.readFileSync(path.join(dir, 'motion.txt'), 'utf8').split(/\r?\n/);
  const pts = []; let t = null;
  for (const l of lines) {
    const m1 = l.match(/pts_time:([\d.]+)/); if (m1) t = Number(m1[1]);
    const m2 = l.match(/YAVG=([\d.]+)/); if (m2 && t !== null) pts.push({ t, y: Number(m2[1]) });
  }
  if (pts.length < 10) die('motion curve too short to judge');
  const mean = a => a.reduce((s, x) => s + x.y, 0) / a.length;
  const n10 = Math.max(3, Math.floor(pts.length * 0.1));
  const peak = Math.max(...pts.map(x => x.y));
  const tailMean = mean(pts.slice(-n10));
  const rests = tailMean <= peak * 0.35;
  let suggestTrim = null;
  if (!rests) {
    const half = pts.slice(Math.floor(pts.length / 2));
    const w = Math.max(2, Math.floor(n10 / 2));
    let best = { v: Infinity, t: null };
    for (let i = 0; i + w <= half.length; i++) { const v = mean(half.slice(i, i + w)); if (v < best.v) best = { v, t: half[i + w - 1].t }; }
    suggestTrim = best.t !== null ? Math.round(best.t * 100) / 100 : null;
  }
  const result = { file: path.relative(root, input), width: p.width, height: p.height, fps: p.fps, duration: p.duration, frames: { dir: path.relative(root, dir), start: 'start.jpg', mid: 'mid.jpg', end: 'end.jpg' }, watermarkReview: { sheet: 'watermark-corners.png', rule: 'Open it. A visible watermark or logo in any corner means the clip is rejected: never crop, blur or paint it out.' }, motion: { peak, tailMean, startMean: mean(pts.slice(0, n10)) }, rests, suggestTrim };
  writeJSONAtomic(path.join(dir, 'inspect.json'), result);
  out(result);
}

function frame() {
  const input = abs(args.in || die('--in required', 2));
  const dst = abs(args.out || die('--out required (a .png path)', 2));
  mkdir(path.dirname(dst));
  const at = args.at || 'end';
  if (at === 'end') ff(['-sseof', '-0.1', '-i', input, '-frames:v', '1', '-update', '1', dst]);
  else ff(['-ss', String(Number(at)), '-i', input, '-frames:v', '1', '-update', '1', dst]);
  out({ ok: true, file: path.relative(root, dst) });
}

// Blender (or any renderer) frame sequence -> a high-quality raw mp4 that `scrub` can then encode once.
//   media.mjs sequence --dir <frames folder> [--pattern frame-%04d.png] [--fps 24] [--out .portfolio/raw/video/blender.mp4]
function sequence() {
  const dir = abs(args.dir || die('--dir required (folder of numbered frames)', 2));
  const pattern = args.pattern && args.pattern !== true ? args.pattern : 'frame-%04d.png';
  const fps = Number(args.fps || 24);
  const dst = abs(args.out && args.out !== true ? args.out : '.portfolio/raw/video/blender.mp4');
  mkdir(path.dirname(dst));
  ff(['-framerate', String(fps), '-i', path.join(dir, pattern), '-c:v', 'libx264', '-crf', '12', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-an', dst]);
  const p = probe(dst);
  out({ ok: true, file: path.relative(root, dst), width: p.width, height: p.height, fps: p.fps, durationSec: Math.round(p.duration * 100) / 100, next: 'media.mjs inspect, then scrub --confirm-clean --provenance blender' });
}

function encodeVariant(inputs, durations, fps, width, crf, trim, xfade, dst) {
  const pre = inputs.map((_, i) => `[${i}:v]fps=${fps},format=yuv420p,setsar=1,settb=AVTB[v${i}]`);
  let joined;
  if (inputs.length === 1) joined = 'v0';
  else if (xfade > 0) {
    let acc = durations[0], last = 'v0';
    for (let i = 1; i < inputs.length; i++) {
      const offset = (acc - xfade).toFixed(3);
      const label = i === inputs.length - 1 ? 'j' : `x${i}`;
      pre.push(`[${last}][v${i}]xfade=transition=fade:duration=${xfade}:offset=${offset}[${label}]`);
      acc = acc + durations[i] - xfade; last = label;
    }
    joined = 'j';
  } else {
    pre.push(`${inputs.map((_, i) => `[v${i}]`).join('')}concat=n=${inputs.length}:v=1:a=0[j]`);
    joined = 'j';
  }
  pre.push(`[${joined}]scale=${width}:-2:flags=lanczos[o]`);
  const a = [];
  for (const f of inputs) a.push('-i', f);
  a.push('-filter_complex', pre.join(';'), '-map', '[o]');
  if (trim) a.push('-t', String(trim));
  a.push('-c:v', 'libx264', '-crf', String(crf), '-preset', 'slow', '-g', '8', '-keyint_min', '8', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', '-an', dst);
  ff(a);
  return fs.statSync(dst).size;
}

function scrub() {
  const inputs = list(args.in).map(abs);
  if (!inputs.length) die('--in required (comma-separated raw video paths)', 2);
  if (!args['confirm-clean']) die("scrub needs --confirm-clean: pass it only after you looked at each clip's watermark-corners.png (from inspect) and there is NO visible watermark or logo. A clip that has one is rejected, never cropped, blurred or painted out.", 2);
  const provenance = args.provenance && args.provenance !== true ? String(args.provenance) : 'file-drop';
  if (!['file-drop', 'higgsfield', 'blender'].includes(provenance)) die('--provenance must be file-drop|higgsfield|blender', 2);
  const profile = args.profile || 'default';
  const base = { default: { crf: 20, w: 1920 }, busy: { crf: 25, w: 1728 }, smooth: { crf: 18, w: 1920 } }[profile] || die('--profile must be default|busy|smooth', 2);
  const maxMB = Number(args['max-mb'] || (inputs.length > 1 ? 14 : 6));
  const xfade = args.xfade ? Number(args.xfade) : 0;
  const trim = args.trim ? Number(args.trim) : null;
  const probes = inputs.map(probe);
  const fps = Math.round(probes[0].fps * 1000) / 1000;
  const dir = path.join(PUB, 'media', 'hero'); mkdir(dir);
  for (const f of fs.readdirSync(dir)) if (HERO_FILES.test(f)) fs.unlinkSync(path.join(dir, f)); // no stale variants
  const variants = [{ w: base.w, budget: maxMB }, { w: 1280, budget: Math.round(maxMB * 0.6 * 10) / 10 }];
  const report = [];
  for (const v of variants) {
    let crf = v.w === 1280 ? base.crf + 1 : base.crf, bytes, tries = 0;
    const dst = path.join(dir, `hero-${v.w}.mp4`);
    for (;;) {
      bytes = encodeVariant(inputs, probes.map(p => p.duration), fps, v.w, crf, trim, xfade, dst);
      if (bytes <= v.budget * 1e6 || tries >= 3) break;
      crf += 2; tries++;
    }
    report.push({ file: pubUrl(dst), width: v.w, crf, bytes, budgetMB: v.budget, overBudget: bytes > v.budget * 1e6 });
  }
  const big = path.join(dir, `hero-${base.w}.mp4`);
  const tmp = path.join(REVIEW, 'hero-frames'); mkdir(tmp);
  ff(['-i', big, '-frames:v', '1', '-update', '1', path.join(tmp, 'first.png')]);
  ff(['-sseof', '-0.1', '-i', big, '-frames:v', '1', '-update', '1', path.join(tmp, 'last.png')]);
  const poster = imageSet(path.join(tmp, 'first.png'), path.join(dir, 'poster'), [1280, 1920], PHOTO_Q);
  const ending = imageSet(path.join(tmp, 'last.png'), path.join(dir, 'ending'), [1280, 1920], PHOTO_Q);
  const result = { at: now(), provenance, profile, inputs: inputs.map(f => path.relative(root, f)), trim, xfade, variants: report, poster: poster.base, ending: ending.base, warnings: report.filter(r => r.overBudget).map(r => `${r.file} is over its ${r.budgetMB} MB budget at crf ${r.crf}; try --profile busy or a shorter --trim`) };
  if (profile === 'smooth' && report.some(r => r.crf > 22)) result.warnings.push('smooth footage pushed past crf 22: check the calm gradient frames for banding');
  writeJSONAtomic(path.join(REVIEW, 'hero-encode.json'), result);
  out(result);
}

function heroStill() {
  // one image for both (--in), or separate frames (--poster and --ending), e.g. the procedural captures
  const posterIn = abs(args.poster && args.poster !== true ? args.poster : args.in || die('--in, or --poster and --ending, required', 2));
  const endingIn = abs(args.ending && args.ending !== true ? args.ending : args.in || die('--ending required with --poster', 2));
  const dir = path.join(PUB, 'media', 'hero'); mkdir(dir);
  for (const f of fs.readdirSync(dir)) if (HERO_FILES.test(f)) fs.unlinkSync(path.join(dir, f)); // no stale variants
  const poster = imageSet(posterIn, path.join(dir, 'poster'), [640, 960, 1280, 1920], PHOTO_Q);
  const ending = imageSet(endingIn, path.join(dir, 'ending'), [640, 960, 1280, 1920], PHOTO_Q);
  out({ ok: true, mode: args.mode || 'still', poster: poster.base, ending: ending.base });
}

function still() {
  const input = abs(args.in || die('--in required', 2));
  const id = args.id || die('--id required', 2);
  if (!/^[a-z0-9-]+$/.test(id)) die('--id must be kebab-case', 2);
  const dir = path.join(PUB, 'media', args.dir || 'projects');
  const q = args.kind === 'ui' ? UI_Q : PHOTO_Q;
  const widths = list(args.widths).map(Number);
  const r = imageSet(input, path.join(dir, id), widths.length ? widths : [960, 1920], q);
  out({ ok: true, id, ...r, files: r.files.map(f => path.relative(root, f)) });
}

function ssim(outFile, src, crop) {
  const o = probe(outFile);
  const ref = [crop ? `crop=${crop}` : null, `scale=${o.width}:${o.height}:flags=lanczos`, 'format=yuv444p'].filter(Boolean).join(',');
  const log = ff(['-i', outFile, '-i', src, '-lavfi', `[1:v]${ref}[ref];[0:v]format=yuv444p[o];[o][ref]ssim`, '-f', 'null', '-']);
  const m = log.match(/All:([\d.]+)/);
  if (!m) die(`could not read SSIM for ${outFile}`);
  return Number(m[1]);
}

function portrait() {
  const input = abs(args.in || die('--in required (the user\'s own photo)', 2));
  const crop = args.crop && args.crop !== true ? String(args.crop) : null;
  if (crop && !/^\d+:\d+:\d+:\d+$/.test(crop)) die('--crop must be w:h:x:y', 2);
  const dir = path.join(PUB, 'media', 'portrait'); mkdir(dir);
  for (const f of fs.readdirSync(dir)) fs.unlinkSync(path.join(dir, f));
  const r = imageSet(input, path.join(dir, 'portrait'), [640, 1200], PORTRAIT_Q, crop);
  const scores = {}, notes = [];
  for (const f of r.files) {
    // Every shipped portrait file must be verified. Some ffmpeg builds write AVIF but cannot decode it:
    // an unverifiable file does not ship.
    if (f.endsWith('.avif') && spawnSync('ffprobe', ['-v', 'error', f]).status !== 0) {
      fs.unlinkSync(f);
      if (!notes.length) notes.push('AVIF removed: this ffmpeg cannot decode AVIF, so it could not be SSIM-verified (WebP and JPEG ship)');
      continue;
    }
    scores[path.relative(root, f).split(path.sep).join('/')] = ssim(f, input, crop);
  }
  const min = Math.min(...Object.values(scores));
  const report = { at: now(), source: path.relative(root, input), sourceSha256: fileHash(input), crop, scores, min, pass: min >= 0.98, notes };
  writeJSONAtomic(path.join(REVIEW, 'portrait-ssim.json'), report);
  out(report);
  if (!report.pass) process.exit(1);
}

function recording() {
  const input = abs(args.in || die('--in required', 2));
  const id = args.id || die('--id required', 2);
  if (!/^[a-z0-9-]+$/.test(id)) die('--id must be kebab-case', 2);
  const dir = path.join(PUB, 'media', 'projects'); mkdir(dir);
  const dst = path.join(dir, `${id}.mp4`);
  const p = probe(input);
  const audio = args['keep-audio'] && p.hasAudio ? ['-c:a', 'aac', '-b:a', '128k'] : ['-an'];
  ff(['-i', input, '-vf', "scale=w='min(1600,iw)':h=-2:flags=lanczos", '-map_metadata', '-1', '-c:v', 'libx264', '-crf', '23', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', ...audio, dst]);
  ff(['-i', dst, '-frames:v', '1', '-q:v', '3', '-update', '1', path.join(dir, `${id}-poster.jpg`)]);
  out({ ok: true, src: pubUrl(dst), poster: pubUrl(path.join(dir, `${id}-poster.jpg`)), bytes: fs.statSync(dst).size });
}

function groupImages(dir) {
  const groups = {};
  if (!fs.existsSync(dir)) return groups;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(IMG_RE); if (!m) continue;
    const g = (groups[m[1]] ||= { widths: new Set(), formats: new Set() });
    g.widths.add(Number(m[2])); g.formats.add(m[3]);
  }
  const res = {};
  for (const [id, g] of Object.entries(groups)) {
    const widths = [...g.widths].sort((a, b) => a - b);
    const fmt = g.formats.has('jpg') ? 'jpg' : [...g.formats][0];
    const p = probe(path.join(dir, `${id}-${widths[widths.length - 1]}.${fmt}`));
    res[id] = { base: pubUrl(path.join(dir, id)), widths, formats: ['avif', 'webp', 'jpg'].filter(x => g.formats.has(x)), width: p.width, height: p.height };
  }
  return res;
}

function manifest() {
  const media = path.join(PUB, 'media');
  const heroDir = path.join(media, 'hero');
  const heroImgs = groupImages(heroDir);
  const videos = fs.existsSync(heroDir) ? fs.readdirSync(heroDir).filter(f => /^hero-\d+\.mp4$/.test(f)).sort((a, b) => parseInt(a.slice(5)) - parseInt(b.slice(5))) : [];
  const detected = videos.length ? 'video' : heroImgs.poster ? 'still' : 'css';
  const heroMode = args['hero-mode'] || detected;
  if (!['procedural', 'video', 'still', 'css'].includes(heroMode)) die('--hero-mode must be procedural|video|still|css', 2);
  if (heroMode === 'procedural' && !(heroImgs.poster && heroImgs.ending)) die('hero-mode procedural needs the captured poster and ending images (run the hero-capture step, then media.mjs hero-still --poster ... --ending ...)');
  if (heroMode === 'video' && !videos.length) die('hero-mode video but no hero-*.mp4 found');
  const hero = heroMode === 'css' ? null : {
    video: heroMode === 'video' ? videos.map(f => { const p = probe(path.join(heroDir, f)); return { src: pubUrl(path.join(heroDir, f)), width: p.width, bytes: fs.statSync(path.join(heroDir, f)).size, duration: Math.round(p.duration * 1000) / 1000 }; }) : [],
    poster: heroImgs.poster || null,
    ending: heroImgs.ending || heroImgs.poster || null,
  };
  const pImgs = groupImages(path.join(media, 'portrait'));
  const ssimFile = path.join(REVIEW, 'portrait-ssim.json');
  const ssimRep = fs.existsSync(ssimFile) ? readJSON(ssimFile) : null;
  const portrait = pImgs.portrait && ssimRep?.pass ? { status: 'ready', ...pImgs.portrait, ssimMin: ssimRep.min }
    // scripts/portrait-discs.py of the flip-dot theme: the wall draws the portrait from tone.webp, the photo is not shipped
    : ['tone', 'dark', 'light'].every(n => fs.existsSync(path.join(media, 'portrait', `${n}.webp`))) ? { status: 'drawn' } : { status: 'pending' };
  const projDir = path.join(media, 'projects');
  const images = Object.entries(groupImages(projDir)).map(([id, v]) => ({ id, ...v }));
  const vids = fs.existsSync(projDir) ? fs.readdirSync(projDir).filter(f => f.endsWith('.mp4')).map(f => {
    const id = f.replace(/\.mp4$/, '');
    const poster = path.join(projDir, `${id}-poster.jpg`);
    return { id, src: pubUrl(path.join(projDir, f)), poster: fs.existsSync(poster) ? pubUrl(poster) : null, bytes: fs.statSync(path.join(projDir, f)).size };
  }) : [];
  const files = {};
  const walk = d => { if (!fs.existsSync(d)) return; for (const n of fs.readdirSync(d).sort()) { const p = path.join(d, n); if (fs.statSync(p).isDirectory()) walk(p); else files[path.relative(root, p).split(path.sep).join('/')] = { sha256: fileHash(p), bytes: fs.statSync(p).size }; } };
  walk(media);
  const provenance = heroMode === 'procedural' || heroMode === 'css' ? 'procedural' : (args.provenance && args.provenance !== true ? String(args.provenance) : 'file-drop');
  const m = { version: 1, generatedAt: now(), heroMode, provenance, hero, portrait, images, videos: vids, files };
  writeJSONAtomic(path.join(root, '.portfolio', 'asset-manifest.json'), m);
  out({ ok: true, heroMode, provenance, detected, portrait: portrait.status, images: images.length, videos: vids.length, files: Object.keys(files).length });
}

const commands = { inspect, frame, sequence, scrub, 'hero-still': heroStill, still, portrait, recording, manifest };
if (!commands[cmd]) die(`usage: media.mjs <${Object.keys(commands).join('|')}> --root <site> [...]`, 2);
commands[cmd]();
