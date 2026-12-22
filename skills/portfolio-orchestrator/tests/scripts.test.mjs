// Tests for the orchestrator scripts. Zero dependencies: `node --test` from this skill's folder
// (or `node --test tests/scripts.test.mjs`). Each test builds a throwaway project in the OS temp folder
// (override with PORTFOLIO_TEST_TMP) and drives the real scripts as a subprocess.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SCRIPTS = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'scripts');
const TMP = process.env.PORTFOLIO_TEST_TMP || os.tmpdir();

function project() {
  fs.mkdirSync(TMP, { recursive: true });
  const root = fs.mkdtempSync(path.join(TMP, 'portfolio-test-'));
  const run = (script, ...args) => {
    const r = spawnSync(process.execPath, [path.join(SCRIPTS, script), ...args, '--root', root], { encoding: 'utf8' });
    let json = null;
    try { json = JSON.parse(r.stdout); } catch { /* status prints text */ }
    return { code: r.status, out: r.stdout, err: r.stderr, json };
  };
  const rs = (...a) => run('runstate.mjs', ...a);
  const ledger = (...a) => run('ledger.mjs', ...a);
  const file = (rel, body = 'x') => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof body === 'string' ? body : JSON.stringify(body)); };
  const state = () => JSON.parse(fs.readFileSync(path.join(root, '.portfolio', 'run-state.json'), 'utf8'));
  const status = id => state().steps[id].status;
  const done = (id, ...outputs) => { for (const o of outputs) file(o); const r = rs('done', id); assert.equal(r.code, 0, `done ${id}: ${r.err}`); };
  // Walk the pipeline to an approved creative package with an empty (zero-cost) plan.
  const toApproval = (provider = 'procedural') => {
    assert.equal(rs('init').code, 0);
    done('preflight', '.portfolio/preflight.json');
    done('intake', '.portfolio/intake.json');
    if (provider !== 'procedural') assert.equal(rs('provider', provider).code, 0);
    file('.portfolio/generation-plan.json', { version: 1, heroModeTarget: provider === 'procedural' ? 'procedural' : 'video', assets: [] });
    done('creative', '.portfolio/design-package.md', 'content/site.json', 'content/projects.json');
    assert.equal(ledger('set-cap').code, 0);
    done('approval-a');
  };
  return { root, rs, ledger, file, state, status, done, toApproval };
}

test('init starts on procedural and skips the three external hero steps', () => {
  const p = project();
  p.rs('init');
  for (const id of ['assets-frame', 'assets-video', 'assets-stills']) assert.equal(p.status(id), 'skipped');
  assert.equal(p.state().meta.heroProvider, 'procedural');
});

test('invalidate keeps provider skips, so a rerun never asks for a start frame under procedural', () => {
  const p = project();
  p.toApproval();
  const r = p.rs('invalidate', 'creative');
  assert.deepEqual(r.json.keptSkippedByProvider.sort(), ['assets-frame', 'assets-stills', 'assets-video']);
  for (const id of ['assets-frame', 'assets-video', 'assets-stills']) assert.equal(p.status(id), 'skipped');
  p.done('creative');
  p.ledger('set-cap');
  p.done('approval-a');
  p.done('build-scaffold', '.portfolio/scaffold.json');
  p.done('github-snapshot', 'data/github.snapshot.json');
  p.done('hero-capture', '.portfolio/raw/hero-capture/poster-1920.png');
  p.rs('block', 'assets-portrait', '--reason', 'portrait pending');
  assert.equal(p.rs('next').json.step, 'assets-process');
});

test('a run-state left broken by an older version heals on next and verify', () => {
  const p = project();
  p.toApproval();
  const s = p.state();
  s.steps['assets-frame'] = { status: 'pending', reason: 'invalidated via creative' };
  fs.writeFileSync(path.join(p.root, '.portfolio', 'run-state.json'), JSON.stringify(s));
  assert.notEqual(p.rs('next').json.step, 'assets-frame');
  assert.equal(p.status('assets-frame'), 'skipped');
});

test('falling back to procedural after a clip fails the watermark check does not strand the run', () => {
  const p = project();
  p.toApproval('file-drop');
  p.done('build-scaffold', '.portfolio/scaffold.json');
  p.done('github-snapshot', 'data/github.snapshot.json');
  p.rs('block', 'assets-portrait', '--reason', 'portrait pending');
  p.done('assets-frame', '.portfolio/raw/start-frame/start.png');
  p.rs('fail', 'assets-video', '--reason', 'visible watermark');
  p.rs('provider', 'procedural');
  assert.equal(p.status('assets-video'), 'skipped');
  assert.equal(p.status('assets-frame'), 'skipped');
  assert.equal(p.rs('next').json.step, 'hero-capture');
  p.done('hero-capture', '.portfolio/raw/hero-capture/poster-1920.png');
  assert.equal(p.rs('next').json.step, 'assets-process');
});

test('switching back restores earlier progress instead of redoing it', () => {
  const p = project();
  p.toApproval('file-drop');
  p.done('assets-frame', '.portfolio/raw/start-frame/start.png');
  p.rs('provider', 'procedural');
  p.rs('provider', 'file-drop');
  assert.equal(p.status('assets-frame'), 'done');
  assert.equal(p.rs('verify').json.stale.includes('assets-frame'), false);
});

test('switching provider marks finished downstream work stale', () => {
  const p = project();
  p.toApproval();
  p.done('build-scaffold', '.portfolio/scaffold.json');
  p.done('github-snapshot', 'data/github.snapshot.json');
  p.done('hero-capture', '.portfolio/raw/hero-capture/poster-1920.png');
  p.done('assets-portrait', 'public/media/portrait/portrait-640.jpg');
  p.done('assets-process', '.portfolio/asset-manifest.json');
  const r = p.rs('provider', 'file-drop');
  assert.ok(r.json.stale.includes('assets-process'));
  assert.equal(p.status('assets-process'), 'stale');
  assert.equal(p.status('hero-capture'), 'skipped');
});

test('changed outputs make a step and everything downstream stale', () => {
  const p = project();
  p.toApproval();
  p.file('content/site.json', 'changed');
  const r = p.rs('verify');
  assert.ok(r.json.stale.includes('creative'));
  assert.ok(r.json.stale.includes('approval-a'));
  assert.equal(p.status('assets-frame'), 'skipped');
});

test('done refuses missing outputs and gates cannot be skipped', () => {
  const p = project();
  p.rs('init');
  assert.equal(p.rs('done', 'preflight').code, 4);
  assert.equal(p.rs('skip', 'approval-a', '--reason', 'x').code, 4);
});

test('under higgsfield a paid step will not start without bound tools', () => {
  const p = project();
  p.toApproval('higgsfield');
  p.done('build-scaffold', '.portfolio/scaffold.json');
  p.done('github-snapshot', 'data/github.snapshot.json');
  p.rs('block', 'assets-portrait', '--reason', 'portrait pending');
  const r = p.rs('next');
  assert.equal(r.code, 3);
  assert.match(r.json.blockedBy, /Higgsfield/);
});

function paidProject() {
  const p = project();
  p.rs('init');
  p.file('.portfolio/generation-plan.json', { version: 1, heroModeTarget: 'video', assets: [
    { id: 'start-frame', kind: 'image', step: 'assets-frame', model: 'm', prompt: 'p, no text, no people', quote: 10, quoteSource: 'catalog', rerolls: 1 },
  ] });
  assert.equal(p.ledger('set-cap').json.cap, 20);
  return p;
}

test('ledger: one unresolved intent at a time, and the cap holds', () => {
  const p = paidProject();
  const a = p.ledger('intent', '--asset', 'start-frame', '--balance', '100');
  assert.equal(a.code, 0);
  assert.equal(p.ledger('intent', '--asset', 'start-frame', '--balance', '100').code, 4);
  p.file('.portfolio/raw/start-frame/a.png');
  p.ledger('submitted', '--intent', a.json.intent, '--job', 'j1');
  assert.equal(p.ledger('settle', '--intent', a.json.intent, '--balance-after', '90', '--status', 'failed').code, 0);
  const b = p.ledger('intent', '--asset', 'start-frame', '--balance', '90');
  assert.equal(b.code, 0);
  p.ledger('settle', '--intent', b.json.intent, '--balance-after', '80', '--status', 'failed');
  assert.equal(p.ledger('intent', '--asset', 'start-frame', '--balance', '80').code, 4, 'attempts used up');
});

test('ledger: a never-submitted call does not use up an attempt, and is refused if money moved', () => {
  const p = paidProject();
  const a = p.ledger('intent', '--asset', 'start-frame', '--balance', '100');
  assert.equal(p.ledger('settle', '--intent', a.json.intent, '--balance-after', '90', '--status', 'failed', '--never-submitted').code, 4);
  assert.equal(p.ledger('settle', '--intent', a.json.intent, '--balance-after', '100', '--status', 'failed', '--never-submitted').code, 0);
  const b = p.ledger('intent', '--asset', 'start-frame', '--balance', '100');
  assert.equal(b.json.attempt, 1);
});

test('ledger: an overcharge halts all paid work', () => {
  const p = paidProject();
  const a = p.ledger('intent', '--asset', 'start-frame', '--balance', '100');
  p.file('.portfolio/raw/start-frame/a.png');
  assert.equal(p.ledger('settle', '--intent', a.json.intent, '--balance-after', '80', '--status', 'ok', '--file', '.portfolio/raw/start-frame/a.png').code, 3);
  const r = p.ledger('intent', '--asset', 'start-frame', '--balance', '80', '--reroll', '--reason', 'x');
  assert.equal(r.code, 3);
  assert.match(r.err, /HALTED/);
});

test('validator: the card style must match the intake choice', () => {
  const p = project();
  p.file('.portfolio/intake.json', { brief: { cards: 'bar' } });
  p.file('content/site.json', { cards: { style: 'core-sample' } });
  const r = spawnSync(process.execPath, [path.join(SCRIPTS, 'validate-contracts.mjs'), '--root', p.root, '--stage', 'creative'], { encoding: 'utf8' });
  assert.ok(JSON.parse(r.stdout).errors.some(e => /cards\.style must match/.test(e)));
});

const validate = (p, stage) => JSON.parse(spawnSync(process.execPath, [path.join(SCRIPTS, 'validate-contracts.mjs'), '--root', p.root, '--stage', stage], { encoding: 'utf8' }).stdout);
const themeErrors = (intakeTheme, theme) => {
  const p = project();
  p.file('.portfolio/intake.json', { brief: { theme: intakeTheme } });
  p.file('content/site.json', theme === undefined ? {} : { theme });
  const r = validate(p, 'creative');
  return { errors: r.errors.filter(e => /site\.json: theme/.test(e)), warnings: r.warnings.filter(e => /site\.json: theme/.test(e)) };
};

test('validator: the theme block must agree with the intake, and older sites without one still pass', () => {
  assert.deepEqual(themeErrors('descent', undefined), { errors: [], warnings: [] });
  assert.deepEqual(themeErrors('descent', { id: 'descent' }).errors, []);
  assert.equal(themeErrors('custom-scene', undefined).errors.length, 0);
  assert.match(themeErrors('custom-scene', undefined).warnings[0], /keeps the STRATA backdrop/);
  assert.match(themeErrors('custom-scene', { id: 'descent' }).errors[0], /must name the custom scene/);
  assert.match(themeErrors('descent', { id: 'night-watch' }).errors[0], /must be descent/);
  assert.deepEqual(themeErrors('custom-scene', { id: 'night-watch', scope: 'page', readout: { word: 'watch', stops: [{ id: 'work', label: 'lamps' }] } }).errors, []);
  assert.match(themeErrors('custom-scene', { id: 'night-watch', readout: { word: 'watch', stops: [] } }).errors[0], /readout\.stops/);
});

test('validator: a custom scene records its concept', () => {
  const run = concept => {
    const p = project();
    p.file('.portfolio/intake.json', { brief: { theme: 'custom-scene', ...(concept ? { concept } : {}) } });
    const r = validate(p, 'intake');
    return { errors: r.errors.filter(e => /brief\.concept/.test(e)), warnings: r.warnings.filter(e => /brief\.concept/.test(e)) };
  };
  assert.equal(run(null).errors.length, 0);
  assert.equal(run(null).warnings.length, 1);
  const good = { name: 'Night watch', idea: 'i', why: 'w', moment: 'm', scope: 'page', references: [{ url: 'https://example.com', took: 't' }] };
  assert.deepEqual(run(good), { errors: [], warnings: [] });
  assert.equal(run({ ...good, scope: 'all', why: '' }).errors.length, 2);
  assert.equal(run({ ...good, references: ['https://example.com'] }).errors.length, 1);
});

// ---------- ready-made themes ----------
const SKILLS = path.join(SCRIPTS, '..', '..');
const scaffold = (root, ...a) => { const r = spawnSync(process.execPath, [path.join(SKILLS, 'nextjs-cinematic-build', 'scripts', 'scaffold.mjs'), '--root', root, ...a], { encoding: 'utf8' }); return { code: r.status, err: r.stderr, json: r.stdout ? JSON.parse(r.stdout) : null }; };
const has = (root, rel) => fs.existsSync(path.join(root, rel));

for (const theme of ['descent', 'flip-dot']) test(`scaffold: ${theme} arrives complete, and its sample content passes the validator`, () => {
  const p = project();
  assert.equal(scaffold(p.root, '--theme', theme, '--sample').code, 0);
  assert.equal(has(p.root, 'src/components/wall/engine.ts'), theme === 'flip-dot');
  assert.equal(has(p.root, 'src/components/hero/HeroScene.tsx'), theme === 'descent');
  // every local import of every file exists
  const files = fs.readdirSync(path.join(p.root, 'src'), { recursive: true }).map(String).filter(f => /\.tsx?$/.test(f));
  for (const f of files) for (const [, spec] of fs.readFileSync(path.join(p.root, 'src', f), 'utf8').matchAll(/(?:from |import\(|import )'((?:\.|@\/)[^']+)'/g)) {
    const base = spec.startsWith('@/') ? path.join('src', spec.slice(2)) : path.join('src', path.dirname(f), spec);
    assert.ok(['', '.ts', '.tsx'].some(x => has(p.root, base + x)), `${f} imports ${spec}, which was not copied`);
  }
  const r = validate(p, 'creative');
  assert.deepEqual(r.errors, []);
});

test('scaffold: a file that was edited is kept, and --force saves the old copy', () => {
  const p = project();
  scaffold(p.root, '--theme', 'descent');
  p.file('src/app/page.tsx', 'mine');
  const kept = scaffold(p.root, '--theme', 'flip-dot');
  assert.equal(kept.code, 1);
  assert.ok(kept.json.kept.includes('src/app/page.tsx'));
  assert.ok(kept.json.leftovers.includes('src/components/hero/HeroScene.tsx'));
  assert.equal(fs.readFileSync(path.join(p.root, 'src/app/page.tsx'), 'utf8'), 'mine');
  assert.equal(scaffold(p.root, '--theme', 'flip-dot', '--force').code, 0);
  assert.equal(fs.readFileSync(path.join(p.root, 'src/app/page.tsx.bak'), 'utf8'), 'mine');
});

test('scaffold: real content is never replaced by the sample, and an unknown theme is refused', () => {
  const p = project();
  p.file('content/site.json', { mine: true });
  assert.match(scaffold(p.root, '--theme', 'flip-dot', '--sample').json.sample, /skipped/);
  assert.equal(JSON.parse(fs.readFileSync(path.join(p.root, 'content/site.json'), 'utf8')).mine, true);
  assert.equal(scaffold(p.root, '--theme', 'nope').code, 2);
});

test('validator: the flip-dot theme checks colours, letters, pictures and figures', () => {
  const p = project();
  scaffold(p.root, '--theme', 'flip-dot', '--sample');
  const edit = (rel, fn) => { const f = path.join(p.root, rel), d = JSON.parse(fs.readFileSync(f, 'utf8')); fn(d); fs.writeFileSync(f, JSON.stringify(d)); };
  edit('content/site.json', s => { s.tokensLight.accent = '#F0C060'; s.wall.word = 'MAЯA'; s.sections.why.reasons[0].body = 'No figure here.'; });
  edit('content/projects.json', d => { d.projects[0].pic = 'teapot'; });
  const { errors } = validate(p, 'creative');
  for (const re of [/tokensLight\.accent on canvas has contrast/, /wall\.word uses Я/, /figure 3 must also be in its body/, /"teapot" is not a picture/]) assert.ok(errors.some(e => re.test(e)), `${re} not in ${errors.join('; ')}`);
});

test('report: an edited DEPLOY-HANDOFF.md is kept', () => {
  const p = project();
  const report = () => spawnSync(process.execPath, [path.join(SKILLS, 'qa-readiness', 'scripts', 'report.mjs'), '--root', p.root], { encoding: 'utf8' });
  p.file('content/site.json', { person: { name: 'A' } });
  assert.equal(report().status, 0);
  assert.equal(report().status, 0); // its own, unedited text may be refreshed
  assert.ok(!has(p.root, '.portfolio/DEPLOY-HANDOFF.new.md'));
  p.file('DEPLOY-HANDOFF.md', 'live at example.com');
  report();
  assert.equal(fs.readFileSync(path.join(p.root, 'DEPLOY-HANDOFF.md'), 'utf8'), 'live at example.com');
  assert.ok(has(p.root, '.portfolio/DEPLOY-HANDOFF.new.md'));
});

// ---------- the skills themselves: every agent has to be able to load them ----------
const SKILL_NAMES = ['cinematic-assets', 'creative-direction', 'nextjs-cinematic-build', 'portfolio-orchestrator', 'qa-readiness'];
test('skills: the front matter follows the Agent Skills format', () => {
  for (const name of SKILL_NAMES) {
    const text = fs.readFileSync(path.join(SKILLS, name, 'SKILL.md'), 'utf8'), head = /^---\n([\s\S]*?)\n---\n/.exec(text)?.[1];
    assert.ok(head, `${name}: no front matter`);
    const fields = Object.fromEntries(head.split('\n').map(l => { const i = l.indexOf(': '); return [l.slice(0, i), l.slice(i + 2)]; }));
    assert.equal(fields.name, name);
    assert.ok(fields.description.length > 40 && fields.description.length <= 1024, `${name}: description is ${fields.description.length} characters, the limit is 1024`);
    assert.ok(!/: |\s#/.test(fields.description), `${name}: a colon or hash breaks plain YAML in the description`);
  }
});

test('plugin files: Claude Code, Codex and Gemini CLI agree on the version', t => {
  const repo = path.join(SKILLS, '..'), files = ['.claude-plugin/plugin.json', '.codex-plugin/plugin.json', 'gemini-extension.json'].map(f => path.join(repo, f));
  if (!files.every(f => fs.existsSync(f))) return t.skip('only in the repository');
  assert.equal(new Set(files.map(f => JSON.parse(fs.readFileSync(f, 'utf8')).version)).size, 1);
  assert.equal(fs.readFileSync(path.join(repo, 'GEMINI.md'), 'utf8'), fs.readFileSync(path.join(repo, 'AGENTS.md'), 'utf8'));
});

test('skills: every file a document points to exists, and nothing points at one computer', () => {
  const walk = d => fs.readdirSync(d, { recursive: true }).map(String).filter(f => f.endsWith('.md') && !f.includes('node_modules') && !/open.(hallmark|unslop)/.test(f)).map(f => path.join(d, f));
  for (const name of SKILL_NAMES) for (const file of walk(path.join(SKILLS, name))) {
    const text = fs.readFileSync(file, 'utf8'), rel = path.relative(SKILLS, file);
    assert.ok(!/~\/Projects|\/home\/|\$STUDIO/.test(text), `${rel} points at somebody's computer`);
    for (const [, ref] of text.matchAll(/`((?:\.\.\/)*(?:[\w-]+\/)*(?:references|scripts|assets|templates|templates-wall|examples)\/[\w./-]+\.(?:md|mjs|json|py|html|ts|tsx))`/g)) {
      const tries = [path.dirname(file), path.join(SKILLS, name), SKILLS, path.join(SKILLS, name, 'templates'), ...['templates', 'templates-wall'].map(t => path.join(SKILLS, 'nextjs-cinematic-build', t))];
      assert.ok(tries.some(t => fs.existsSync(path.join(t, ref))), `${rel} points at ${ref}, which does not exist`);
    }
  }
});
