#!/usr/bin/env node
// Validates the hand-off files described in references/contracts.md.
// Usage: node validate-contracts.mjs --root <site> [--stage intake|creative|github-snapshot|assets-process|build-wire|all]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs, rootFrom, out } from './lib.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));

const args = parseArgs(process.argv.slice(2));
const root = rootFrom(args);
const stage = args.stage || 'all';
const errors = [];
const warnings = [];
const err = (f, m) => errors.push(`${f}: ${m}`);
const warn = (f, m) => warnings.push(`${f}: ${m}`);

function load(rel) {
  const abs = path.join(root, rel);
  if (!fs.existsSync(abs)) { err(rel, 'missing'); return null; }
  try { return JSON.parse(fs.readFileSync(abs, 'utf8').replace(/^﻿/, '')); } catch (e) { err(rel, `invalid JSON (${e.message})`); return null; }
}
const isStr = v => typeof v === 'string' && v.trim().length > 0;
const SOURCES = ['repo', 'you-said', 'measured', 'resume'];
function walkStrings(v, fn, p = '$') {
  if (typeof v === 'string') fn(v, p);
  else if (Array.isArray(v)) v.forEach((x, i) => walkStrings(x, fn, `${p}[${i}]`));
  else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walkStrings(x, fn, `${p}.${k}`);
}
const noTodo = (rel, obj) => walkStrings(obj, (s, p) => { if (/\bTODO\b/.test(s)) err(rel, `TODO left at ${p}`); });

function intake() {
  const f = '.portfolio/intake.json'; const d = load(f); if (!d) return;
  if (!isStr(d.person?.name)) err(f, 'person.name required');
  if (!isStr(d.person?.role)) err(f, 'person.role required');
  if (!['mailto', 'form', 'links'].includes(d.contact?.method)) err(f, 'contact.method must be mailto|form|links');
  if (d.contact?.method === 'form' && !isStr(d.contact?.formEndpoint)) err(f, 'contact.formEndpoint required for form');
  if (d.contact?.method === 'mailto' && !isStr(d.links?.email)) err(f, 'links.email required for mailto');
  if (!['provided', 'pending'].includes(d.portrait?.status)) err(f, 'portrait.status must be provided|pending');
  if (d.portrait?.status === 'provided' && !fs.existsSync(path.join(root, d.portrait.path || ''))) err(f, 'portrait.path does not exist');
  if (!Array.isArray(d.flagships) || d.flagships.length < 1 || d.flagships.length > 5) err(f, 'flagships must list 1 to 5 projects');
  else if (d.flagships.length > 3) warn(f, 'more than 3 flagships: every one needs a full case study, so make sure each has enough to say');
  if (!['procedural', 'tier1-mid', 'tier1-top', 'tier2', 'no-video'].includes(d.budget?.posture)) err(f, 'budget.posture invalid');
  const prov = d.heroProvider ?? 'procedural';
  if (!['procedural', 'file-drop', 'blender', 'higgsfield'].includes(prov)) err(f, 'heroProvider must be procedural|file-drop|blender|higgsfield');
  if (prov === 'higgsfield' && !['tier1-mid', 'tier1-top', 'tier2'].includes(d.budget?.posture)) warn(f, 'heroProvider higgsfield normally pairs with a tier1-* or tier2 budget posture');
  if (prov === 'procedural' && d.budget?.posture && d.budget.posture !== 'procedural' && d.budget.posture !== 'no-video') warn(f, 'a paid budget posture is set but heroProvider is procedural: nothing will be spent');
  for (const x of d.facts || []) if (!['resume', 'you-said'].includes(x.source)) err(f, `fact "${x.text}" needs source resume|you-said`);
  if (!isStr(d.links?.github)) warn(f, 'no GitHub username: strata will be self-reported only');
  if (d.person?.lookingFor !== undefined && !isStr(d.person.lookingFor)) err(f, 'person.lookingFor must be a non-empty string when present');
  if (d.resume?.publish === true) {
    if (!isStr(d.resume.publicPath) || !d.resume.publicPath.startsWith('/')) err(f, 'resume.publicPath (for example /Name_Resume.pdf) is required when resume.publish is true');
    else if (!fs.existsSync(path.join(root, 'public', d.resume.publicPath))) err(f, `resume.publish is true but public${d.resume.publicPath} does not exist: copy the PDF there`);
  }
  lookAndFeel(f, d);
}

const ROLE_FAMILIES = ['backend', 'frontend', 'fullstack', 'devops', 'data', 'ml', 'mobile', 'other'];
const PROOF_KINDS = ['event-pipeline', 'request-trace', 'custom', 'none'];
/** The look-and-feel batch (brief), motion tier and role proof. Missing blocks are warnings so older intakes still run,
 *  but the orchestrator must ask before `creative` (see SKILL.md, Intake batch 2). */
function lookAndFeel(f, d) {
  if (d.person?.roleFamily !== undefined && !ROLE_FAMILIES.includes(d.person.roleFamily)) err(f, `person.roleFamily must be one of ${ROLE_FAMILIES.join('|')}`);
  if (d.person?.roleFamily === undefined) warn(f, 'person.roleFamily missing: the role-proof choice depends on it');
  const b = d.brief;
  if (!b) warn(f, 'no brief: ask the look-and-feel batch before the creative step');
  else {
    if (!['descent', 'flip-dot', 'custom-scene', 'clip'].includes(b.theme)) err(f, 'brief.theme must be descent|flip-dot|custom-scene|clip');
    if (!['calm', 'cinematic', 'intense'].includes(b.mood)) err(f, 'brief.mood must be calm|cinematic|intense');
    if (!['brand', 'recommended', 'custom'].includes(b.palette?.source)) err(f, 'brief.palette.source must be brand|recommended|custom');
    if (['brand', 'custom'].includes(b.palette?.source) && !(Array.isArray(b.palette.colors) && b.palette.colors.length >= 1 && b.palette.colors.every(c => /^#[0-9a-fA-F]{6}$/.test(c)))) err(f, 'brief.palette.colors must list at least one #rrggbb colour for brand or custom');
    if (!['slow', 'medium', 'fast'].includes(b.speed)) err(f, 'brief.speed must be slow|medium|fast');
    if (b.stack !== undefined && !['map', 'rows', 'dial'].includes(b.stack)) err(f, 'brief.stack must be map|rows|dial');
    if (b.stack !== undefined && ['flip-dot', 'descent'].includes(b.theme) && (b.theme === 'flip-dot') !== (b.stack === 'dial')) err(f, 'brief.stack: dial goes with the flip-dot theme, map and rows with descent');
    if (b.cards !== undefined && !['bar', 'core-sample'].includes(b.cards)) err(f, 'brief.cards must be bar|core-sample');
    if (!['alternate', 'left', 'right', 'center'].includes(b.textSide)) err(f, 'brief.textSide must be alternate|left|right|center');
    if (b.references !== undefined && !Array.isArray(b.references)) err(f, 'brief.references must be a list');
    if (b.avoid !== undefined && !Array.isArray(b.avoid)) err(f, 'brief.avoid must be a list');
    if (b.theme === 'custom-scene') {
      // Warnings when absent, so intakes written before this field existed still run.
      const c = b.concept;
      if (!c) warn(f, 'brief.concept missing: record the theme the user picked (creative-direction/references/theme-options.md)');
      else {
        for (const k of ['name', 'idea', 'why', 'moment']) if (!isStr(c[k])) err(f, `brief.concept.${k} required`);
        if (!['hero', 'page'].includes(c.scope)) err(f, 'brief.concept.scope must be hero|page');
        if (c.references !== undefined && !(Array.isArray(c.references) && c.references.every(r => isStr(r?.url) && isStr(r?.took)))) err(f, 'brief.concept.references must be a list of { url, took }');
      }
    }
    if (b.theme === 'clip' && !['file-drop', 'blender', 'higgsfield'].includes(d.heroProvider)) err(f, 'brief.theme clip needs heroProvider file-drop|blender|higgsfield');
  }
  if (!d.motion) warn(f, 'no motion tier: ask calm|matched|bold before the creative step');
  else if (!['calm', 'matched', 'bold'].includes(d.motion.tier)) err(f, 'motion.tier must be calm|matched|bold');
  if (!d.proof) warn(f, 'no proof choice: ask the role-proof question before the creative step');
  else {
    if (!PROOF_KINDS.includes(d.proof.kind)) err(f, `proof.kind must be one of ${PROOF_KINDS.join('|')}`);
    if (d.proof.kind !== 'none' && !isStr(d.proof.project)) err(f, 'proof.project (the flagship repo it is built from) is required');
    if (d.proof.kind !== 'none' && isStr(d.proof.project) && !(d.flagships || []).includes(d.proof.project)) err(f, 'proof.project must be one of the flagships');
  }
}

function creative() {
  const s = load('content/site.json');
  if (s) {
    const f = 'content/site.json';
    for (const k of ['title', 'description']) if (!isStr(s.meta?.[k])) err(f, `meta.${k} required`);
    for (const k of ['canvas', 'panel', 'text', 'textSecondary', 'accent']) if (!/^#[0-9a-fA-F]{6}$/.test(s.tokens?.[k] || '')) err(f, `tokens.${k} must be #rrggbb`);
    for (const k of ['canvas']) if (/^#(000000|ffffff)$/i.test(s.tokens?.[k] || '')) err(f, 'canvas must not be pure black or white');
    if (!/^\d{1,3},\d{1,3},\d{1,3}$/.test(s.tokens?.scrim || '')) err(f, 'tokens.scrim must be "r,g,b"');
    for (const k of ['display', 'body', 'mono']) if (!isStr(s.fonts?.[k]?.family)) err(f, `fonts.${k}.family required`);
    if (/^(Inter|Roboto)$/i.test(s.fonts?.display?.family || '')) err(f, 'display face must not be Inter or Roboto');
    const bands = s.hero?.bands || [];
    if (!bands.length) err(f, 'hero.bands required');
    let last = -1;
    bands.forEach((b, i) => {
      const [a, z] = b.range || [];
      if (!(a >= 0 && z <= 1 && a < z)) err(f, `band ${i} range invalid`);
      if (a < last) err(f, `band ${i} overlaps the previous band`);
      last = z;
      if (!Array.isArray(b.lines) || !b.lines.every(isStr)) err(f, `band ${i} lines required`);
    });
    for (const k of ['settle', 'static']) if (!isStr(s.hero?.[k]?.headline)) err(f, `hero.${k}.headline required`);
    for (const k of ['core', 'work', 'experience', 'contact']) if (!s.sections?.[k]) err(f, `sections.${k} required`);
    if (!isStr(s.sections?.core?.portraitAlt)) err(f, 'sections.core.portraitAlt required');
    for (const it of s.sections?.experience?.items || []) if (!SOURCES.includes(it.source)) err(f, `experience item ${it.org} needs a source`);
    noTodo(f, s);
    themeCheck(s);
    sceneCheck(s);
    motionAndProof(s);
    skillsAndContact(s);
  }
  const p = load('content/projects.json');
  if (p) {
    const f = 'content/projects.json';
    const slugs = new Set();
    for (const pr of p.projects || []) {
      const id = pr.slug || '?';
      if (!/^[a-z0-9-]+$/.test(pr.slug || '')) err(f, `${id}: slug must be kebab-case`);
      if (slugs.has(pr.slug)) err(f, `${id}: duplicate slug`); slugs.add(pr.slug);
      if (!isStr(pr.title) || !isStr(pr.oneLiner)) err(f, `${id}: title and oneLiner required`);
      if (!pr.repo && !Array.isArray(pr.selfReportedStack)) err(f, `${id}: needs repo or selfReportedStack`);
      if (pr.flagship) {
        const cs = pr.caseStudy;
        if (!cs) { err(f, `${id}: flagship needs caseStudy`); continue; }
        for (const k of ['interface', 'logic', 'memory', 'metal', 'core']) if (!cs[k]) err(f, `${id}: caseStudy.${k} required`);
        const nodes = cs.logic?.architecture?.nodes || [];
        const ids = new Set(nodes.map(n => n.id));
        if (nodes.length < 2) err(f, `${id}: architecture needs at least 2 nodes`);
        for (const e of cs.logic?.architecture?.edges || []) if (!ids.has(e.from) || !ids.has(e.to)) err(f, `${id}: edge ${e.from}->${e.to} references an unknown node`);
        const needSource = [...(cs.logic?.decisions || []), ...(cs.core?.outcomes || [])];
        if (cs.metal?.hardestBug) needSource.push(cs.metal.hardestBug);
        if (cs.memory) needSource.push(cs.memory);
        if (cs.metal) needSource.push(cs.metal);
        for (const x of needSource) if (!SOURCES.includes(x.source)) err(f, `${id}: every decision, outcome, memory, metal and hardestBug needs source ${SOURCES.join('|')}`);
        for (const o of cs.core?.outcomes || []) if (o.source === 'measured' && !isStr(o.evidence)) err(f, `${id}: measured outcome "${o.claim}" needs evidence`);
        if ((cs.logic?.decisions || []).length < 2) warn(f, `${id}: fewer than 2 decisions reads shallow`);
        for (const c of cs.code || []) {
          if (!/^[0-9a-f]{40}$/.test(c.commit || '')) err(f, `${id}: code excerpt ${c.path} needs a full 40-char commit SHA`);
          if (!isStr(c.snippet)) err(f, `${id}: code excerpt ${c.path} needs snippet`);
        }
      }
    }
    noTodo(f, p);
  }
  const g = load('.portfolio/generation-plan.json');
  if (g) {
    const f = '.portfolio/generation-plan.json';
    const ids = new Set();
    if (g.heroModeTarget === 'procedural' && (g.assets || []).length) err(f, 'a procedural hero plans no paid assets: assets must be []');
    if (!['procedural', 'video', 'still', 'css', undefined].includes(g.heroModeTarget)) err(f, 'heroModeTarget must be procedural|video|still|css');
    for (const a of g.assets || []) {
      if (ids.has(a.id)) err(f, `duplicate asset ${a.id}`); ids.add(a.id);
      if (!['assets-frame', 'assets-video', 'assets-stills'].includes(a.step)) err(f, `${a.id}: step must be a paid asset step`);
      if (typeof a.quote !== 'number') err(f, `${a.id}: quote must be a number`);
      if (!['cost-preview', 'catalog'].includes(a.quoteSource)) err(f, `${a.id}: quoteSource must be cost-preview|catalog`);
      if (!isStr(a.prompt)) err(f, `${a.id}: prompt required`);
      else {
        if (!/no text/i.test(a.prompt)) err(f, `${a.id}: prompt must include the no-text guard`);
        if (!/no (people|person|faces|human)/i.test(a.prompt)) err(f, `${a.id}: prompt must include the no-people guard`);
      }
      if (a.from && !ids.has(a.from)) err(f, `${a.id}: from "${a.from}" must reference an earlier asset`);
    }
  }
  const dp = path.join(root, '.portfolio/design-package.md');
  if (!fs.existsSync(dp)) err('.portfolio/design-package.md', 'missing');
}

function snapshot() {
  const f = 'data/github.snapshot.json'; const d = load(f); if (!d) return;
  if (!isStr(d.fetchedAt)) err(f, 'fetchedAt required');
  for (const [name, r] of Object.entries(d.repos || {})) {
    if (!isStr(r.source) || !isStr(r.languagesSource)) err(f, `${name}: source URLs required`);
    const sum = (r.strata || []).reduce((a, x) => a + x.pct, 0);
    if ((r.strata || []).length && Math.abs(sum - 100) > 0.001) err(f, `${name}: strata must sum to 100 (got ${sum})`);
  }
}

function skillsAndContact(s) {
  const f = 'content/site.json';
  const sk = s.sections?.skills;
  if (sk) {
    if (!isStr(sk.heading)) err(f, 'sections.skills needs a heading');
    if (!SOURCES.includes(sk.source)) err(f, `sections.skills.source must be ${SOURCES.join('|')}`);
    if (!Array.isArray(sk.groups) || !sk.groups.length) err(f, 'sections.skills.groups must list at least one group');
    if (sk.style !== undefined && !['map', 'rows', 'dial'].includes(sk.style)) err(f, 'sections.skills.style must be map|rows|dial');
    const wantStack = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, '.portfolio/intake.json'), 'utf8').replace(/^﻿/, '')).brief?.stack; } catch { return undefined; } })();
    if (wantStack && (sk.style ?? 'rows') !== wantStack) err(f, `sections.skills.style must match the intake choice (${wantStack})`);
    if (sk.style === 'map' && !isStr(sk.hub)) err(f, 'sections.skills.hub (the label at the centre of the map) is required for the map style');
    if (sk.style === 'map' && (sk.groups || []).length > 8) warn(f, 'a map with more than 8 groups gets crowded: merge groups');
    const flagshipSlugs = (() => { try { return new Set(JSON.parse(fs.readFileSync(path.join(root, 'content/projects.json'), 'utf8').replace(/^﻿/, '')).projects.filter(x => x.flagship).map(x => x.slug)); } catch { return new Set(); } })();
    for (const g of sk.groups || []) {
      if (!isStr(g.name) || !Array.isArray(g.items) || !g.items.length) { err(f, `sections.skills group "${g.name}" needs a name and at least one item`); continue; }
      for (const it of g.items) {
        const name = typeof it === 'string' ? it : it?.name;
        if (!isStr(name)) err(f, `sections.skills group "${g.name}" has an item without a name`);
        if (it && typeof it === 'object') for (const slug of [...(it.in || []), ...(it.makes || [])]) if (!flagshipSlugs.has(slug)) err(f, `sections.skills item "${name}" is tagged with "${slug}", which is not a flagship slug in content/projects.json`);
      }
    }
  }
  const c = s.sections?.contact;
  if (!c) return;
  const acts = c.actions;
  if (acts !== undefined) {
    if (!Array.isArray(acts)) err(f, 'sections.contact.actions must be a list');
    for (const a of acts || []) {
      if (a.kind === 'link') { if (!isStr(a.label) || !isStr(a.href)) err(f, 'contact action link needs label and href'); }
      else if (a.kind === 'copy') { if (!isStr(a.label) || !isStr(a.value) || !isStr(a.copiedLabel)) err(f, 'contact action copy needs label, value and copiedLabel'); }
      else err(f, 'contact action kind must be link|copy');
    }
  }
  const intake = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, '.portfolio/intake.json'), 'utf8').replace(/^﻿/, '')); } catch { return null; } })();
  if (intake?.contact?.method === 'mailto') {
    const hasFallback = (acts || []).some(a => a.kind === 'copy') && ((acts || []).some(a => a.kind === 'link' && /^https?:/.test(a.href)) || /^https?:/.test(c.cta?.href || ''));
    if (!hasFallback) warn(f, 'mailto opens nothing for visitors without a mail client: add a copy-the-address action and a LinkedIn or webmail link (sections.contact.actions)');
  }
  if (intake?.resume?.publish === true && intake.resume.publicPath) {
    const all = JSON.stringify(s);
    if (!all.includes(intake.resume.publicPath)) warn(f, `the résumé is published at ${intake.resume.publicPath} but nothing links to it`);
  }
}

const STAGE_IDS = ['api', 'outbox', 'worker', 'queue', 'dispatcher', 'receiver'];
const LOG_KEYS = ['accepted', 'duplicate', 'outbox', 'claimed', 'enqueued', 'posting', 'delivered', 'failed', 'retry', 'deadLetter', 'replay', 'receiverUp', 'receiverDown', 'idle'];
const CONTROL_KEYS = ['send', 'duplicate', 'receiverUp', 'receiverDown', 'replay', 'reset'];
const STATE_KEYS = ['events', 'outbox', 'pending', 'inFlight', 'completed', 'failed', 'deadLetter'];
function motionAndProof(s) {
  const f = 'content/site.json';
  if (s.motion !== undefined && !['calm', 'matched', 'bold'].includes(s.motion?.tier)) err(f, 'motion.tier must be calm|matched|bold');
  if (s.cards !== undefined && !['bar', 'core-sample'].includes(s.cards?.style)) err(f, 'cards.style must be bar|core-sample');
  const intake = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, '.portfolio/intake.json'), 'utf8').replace(/^﻿/, '')); } catch { return null; } })();
  if (intake?.motion?.tier && s.motion?.tier !== intake.motion.tier) err(f, `motion.tier must match the intake choice (${intake.motion.tier})`);
  if (intake?.brief?.cards && (s.cards?.style ?? 'core-sample') !== intake.brief.cards) err(f, `cards.style must match the intake choice (${intake.brief.cards})`);
  const want = intake?.proof?.kind;
  if (want && want !== 'none' && !s.proof) err(f, `proof is missing: the intake chose ${want}`);
  if (want === 'none' && s.proof) warn(f, 'proof is set but the intake chose none');
  const p = s.proof;
  if (!p) return;
  if (p.kind !== 'event-pipeline') { warn(f, `proof.kind ${p.kind} has no built-in component: build it from the user's real project (role-proof.md) and keep the same honesty rules`); return; }
  for (const k of ['project', 'kicker', 'heading', 'intro', 'disclaimer']) if (!isStr(p[k])) err(f, `proof.${k} required`);
  if (JSON.stringify((p.stages || []).map(x => x.id)) !== JSON.stringify(STAGE_IDS)) err(f, `proof.stages must be exactly ${STAGE_IDS.join(', ')} in that order`);
  for (const st of p.stages || []) if (!isStr(st.label) || !isStr(st.note)) err(f, `proof.stages ${st.id}: label and note required`);
  const r = p.rules || {};
  for (const k of ['baseDelayMs', 'maxDelayMs', 'maxAttempts', 'replayExtraAttempts']) if (!(typeof r[k] === 'number' && r[k] > 0)) err(f, `proof.rules.${k} must be a positive number`);
  if (!['repo', 'you-said'].includes(r.source)) err(f, 'proof.rules.source must be repo|you-said (the rules must come from the real project)');
  for (const k of CONTROL_KEYS) if (!isStr(p.controls?.[k])) err(f, `proof.controls.${k} required`);
  for (const k of STATE_KEYS) if (!isStr(p.states?.[k])) err(f, `proof.states.${k} required`);
  for (const k of LOG_KEYS) if (!isStr(p.log?.[k])) err(f, `proof.log.${k} required`);
  if (!/simulat/i.test(p.disclaimer || '')) err(f, 'proof.disclaimer must say it is a simulation (no measured or invented numbers presented as real)');
  const projects = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'content/projects.json'), 'utf8').replace(/^﻿/, '')).projects; } catch { return []; } })();
  if (!projects.some(x => x.slug === p.project && x.flagship)) err(f, `proof.project "${p.project}" must be the slug of a flagship in content/projects.json`);
}

/** site.theme: absent means the STRATA descent. A custom theme must not inherit the descent's words. */
function themeCheck(s) {
  const f = 'content/site.json';
  const theme = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, '.portfolio/intake.json'), 'utf8').replace(/^﻿/, '')).brief?.theme; } catch { return undefined; } })();
  const t = s.theme;
  if (!t) { if (theme === 'flip-dot') err(f, 'theme missing: the intake chose flip-dot'); if (theme === 'custom-scene') warn(f, 'theme missing: without it a custom scene keeps the STRATA backdrop, margin traces and depth readout'); return; }
  if (!/^[a-z0-9-]+$/.test(t.id || '')) err(f, 'theme.id must be descent or a kebab-case name');
  if (theme === 'custom-scene' && t.id === 'descent') err(f, 'theme.id must name the custom scene: the intake did not choose the descent');
  if (theme === 'descent' && t.id !== 'descent') err(f, 'theme.id must be descent: that is what the intake chose');
  if (theme === 'flip-dot' && t.id !== 'flip-dot') err(f, 'theme.id must be flip-dot: that is what the intake chose');
  if (t.id === 'flip-dot') wallCheck(s);
  if (t.scope !== undefined && !['hero', 'page'].includes(t.scope)) err(f, 'theme.scope must be hero|page');
  if (t.backdrop !== undefined && !['contours', 'none'].includes(t.backdrop)) err(f, 'theme.backdrop must be contours|none');
  if (t.traces !== undefined && typeof t.traces !== 'boolean') err(f, 'theme.traces must be true or false');
  const r = t.readout;
  if (r) {
    if (!isStr(r.word)) err(f, 'theme.readout.word required');
    if (!Array.isArray(r.stops) || !r.stops.length || !r.stops.every(x => isStr(x?.id) && isStr(x?.label))) err(f, 'theme.readout.stops must be a list of { id, label }');
  }
}

/** WCAG contrast of two #rrggbb colours. */
function contrast(a, b) {
  const lum = h => { const [r, g, l] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * l; };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}
/** The names in a source file, so this list never falls behind the theme (nextjs-cinematic-build/templates-wall). */
function wallFile(name) {
  const own = path.join(root, 'src/components/wall', name), ready = path.join(HERE, '../../nextjs-cinematic-build/templates-wall/src/components/wall', name);
  const file = [own, ready].find(p => fs.existsSync(p));
  return file ? fs.readFileSync(file, 'utf8') : '';
}
/** The flip-dot theme: two sets of colours, a name the wall can write, and pictures that exist. */
function wallCheck(s) {
  const f = 'content/site.json', hex = /^#[0-9a-fA-F]{6}$/;
  if (!s.tokensLight) err(f, 'tokensLight required: the flip-dot theme has a light mode');
  for (const [name, t] of [['tokens', s.tokens], ['tokensLight', s.tokensLight]]) {
    if (!t) continue;
    const bad = ['canvas', 'panel', 'text', 'textSecondary', 'line', 'accent', 'accentAlt'].filter(k => !hex.test(t[k] || ''));
    if (name === 'tokensLight') for (const k of bad) err(f, `tokensLight.${k} must be #rrggbb`);
    if (bad.length) continue;
    // Text, and the accent as text, sit on the canvas. The canvas colour is the text on accent shapes.
    for (const [k, min] of [['text', 7], ['textSecondary', 4.5], ['accent', 4.5], ['accentAlt', 7]]) { const c = contrast(t[k], t.canvas); if (c < min) err(f, `${name}.${k} on canvas has contrast ${c.toFixed(1)}, needs ${min}`); }
    if (t.shape !== undefined && !hex.test(t.shape)) err(f, `${name}.shape must be #rrggbb`);
    else if (t.shape && contrast(t.shape, t.canvas) < 3) err(f, `${name}.shape on canvas has contrast ${contrast(t.shape, t.canvas).toFixed(1)}, needs 3: the contact button has its label on it`);
  }
  const letters = new Set([...wallFile('glyphs.ts').matchAll(/"(\\?.)":\s*\[/g)].map(m => m[1].slice(-1)));
  const canWrite = (text, where) => { const miss = [...new Set(text)].filter(c => !letters.has(c) && !letters.has(c.toUpperCase())); if (letters.size && miss.length) err(f, `${where} uses ${miss.join(' ')}, which the wall has no outline for (scripts/glyphs.py adds characters)`); };
  const word = s.wall?.word ?? s.person?.name?.split(' ')[0] ?? '', extra = s.wall?.extra ?? '';
  if (!isStr(word)) err(f, 'wall.word required: the name the wall writes');
  canWrite(word + extra, 'wall.word');
  if (word.length > 9 || extra.length > 9) warn(f, 'wall.word and wall.extra read best up to 9 letters: a longer name gets small');
  const pics = new Set([...(wallFile('pics.ts').split('export const PICS')[1] ?? '').matchAll(/^\s{2}'?([\w-]+)'?: \{ draw/gm)].map(m => m[1]));
  const known = (id, where) => { if (pics.size && !pics.has(id)) err(f, `${where}: "${id}" is not a picture in components/wall/pics.ts (${[...pics].join(', ')})`); };
  for (const it of s.sections?.experience?.items || []) if (it.pic !== undefined) known(it.pic, `experience item ${it.org}`);
  const projects = (() => { try { return JSON.parse(fs.readFileSync(path.join(root, 'content/projects.json'), 'utf8').replace(/^\uFEFF/, '')).projects; } catch { return []; } })().filter(p => p.flagship);
  for (const p of projects) { if (p.pic === undefined) warn(f, `${p.slug} has no pic in projects.json: choose the picture that shows what it does`); else known(p.pic, p.slug); }
  if (new Set(projects.map(p => p.pic)).size < projects.length) warn(f, 'two projects share a picture: give each its own');
  for (const r of s.sections?.why?.reasons || []) {
    if (!isStr(r.figure) || !isStr(r.heading) || !isStr(r.body)) { err(f, 'sections.why.reasons need figure, heading and body'); continue; }
    canWrite(r.figure + (r.before ?? ''), `reason "${r.heading}"`);
    // The wall is decoration: whoever cannot see it must find the same figure in the words.
    if (!r.body.includes((r.figure.match(/[\d.,]+/) ?? [r.figure])[0])) err(f, `reason "${r.heading}": the figure ${r.figure} must also be in its body`);
  }
  if (s.sections?.why?.tools && !SOURCES.includes(s.sections.why.tools.source)) err(f, 'sections.why.tools.source required');
  const skills = (s.sections?.skills?.groups || []).flatMap(g => g.items || []).length;
  if (s.sections?.skills && (skills < 5 || skills > 14)) warn(f, `${skills} skills on the dial: 5 to 14 fit`);
  if ((s.sections?.contact?.actions || []).length > 3) warn(f, 'the contact discs show the main link and the first 3 actions');
}

function sceneCheck(s) {
  const sc = s.hero?.scene;
  if (!sc) return;
  const f = 'content/site.json';
  const num = (k, lo, hi) => { if (sc[k] !== undefined && !(typeof sc[k] === 'number' && sc[k] >= lo && sc[k] <= hi)) err(f, `hero.scene.${k} must be a number from ${lo} to ${hi}`); };
  num('seed', 0, 1e6); num('plates', 4, 24); num('hazeAt', 0.1, 0.9); num('hazeWidth', 0.02, 0.3); num('decelFrom', 0.4, 0.95); num('fog', 0.5, 1.6); num('haze', 0.5, 1.4);
}

function manifest() {
  const f = '.portfolio/asset-manifest.json'; const m = load(f); if (!m) return;
  if (!['procedural', 'video', 'still', 'css'].includes(m.heroMode)) err(f, 'heroMode must be procedural|video|still|css');
  if (!['procedural', 'file-drop', 'blender', 'higgsfield'].includes(m.provenance)) err(f, 'provenance must be procedural|file-drop|blender|higgsfield');
  if (m.heroMode === 'procedural' && (m.hero?.video || []).length) err(f, 'heroMode procedural must have no hero.video entries');
  if (m.heroMode === 'procedural' && !m.hero?.ending) err(f, 'heroMode procedural needs hero.ending (the static-hero fallback frame)');
  if (m.heroMode === 'procedural' && m.provenance !== 'procedural') err(f, 'a procedural hero has provenance procedural');
  if (m.heroMode === 'video' && !(m.hero?.video || []).length) err(f, 'heroMode video needs hero.video entries');
  if (m.heroMode !== 'css' && !m.hero?.poster) err(f, 'hero.poster required unless heroMode is css');
  const pub = p => path.join(root, 'public', p.replace(/^\//, ''));
  const checkImg = (img, label) => {
    if (!img) return;
    const ok = (img.widths || []).some(w => (img.formats || []).some(fm => fs.existsSync(pub(`${img.base}-${w}.${fm}`))));
    if (!ok) err(f, `${label}: no files found for base ${img.base}`);
  };
  for (const v of m.hero?.video || []) if (!fs.existsSync(pub(v.src))) err(f, `hero video missing: ${v.src}`);
  checkImg(m.hero?.poster, 'hero.poster'); checkImg(m.hero?.ending, 'hero.ending');
  if (m.portrait?.status === 'ready') {
    checkImg(m.portrait, 'portrait');
    if (!(m.portrait.ssimMin >= 0.98)) err(f, 'portrait.ssimMin must be >= 0.98 (untouched-photo proof)');
  } else if (m.portrait?.status === 'drawn') {
    for (const n of ['tone', 'dark', 'light']) if (!fs.existsSync(pub(`/media/portrait/${n}.webp`))) err(f, `a drawn portrait needs public/media/portrait/${n}.webp (scripts/portrait-discs.py)`);
  } else if (m.portrait?.status !== 'pending') err(f, 'portrait.status must be ready|drawn|pending');
  for (const i of m.images || []) checkImg(i, `image ${i.id}`);
  for (const v of m.videos || []) if (!fs.existsSync(pub(v.src))) err(f, `video missing: ${v.src}`);
}

function build() {
  for (const rel of ['package.json', 'next.config.mjs', 'src/app/layout.tsx', 'src/app/page.tsx', 'out/index.html']) if (!fs.existsSync(path.join(root, rel))) err(rel, 'missing');
}

const stages = {
  intake: [intake],
  creative: [intake, creative],
  'github-snapshot': [snapshot],
  'assets-process': [manifest],
  'build-wire': [creative, snapshot, manifest, build],
  all: [intake, creative, snapshot, manifest, build],
};
if (!stages[stage]) { console.error(`unknown stage ${stage}`); process.exit(2); }
for (const fn of stages[stage]) fn();
out({ ok: errors.length === 0, stage, errors, warnings });
process.exit(errors.length ? 1 : 0);
