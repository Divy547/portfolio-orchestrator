// Build-time content loaders (server components only: uses node:fs). Shapes are defined in
// portfolio-orchestrator/references/contracts.md. Static export renders everything at build time.
// Client components receive plain props; type-only imports from this file are safe anywhere.
import fs from 'node:fs';
import path from 'node:path';
import { PICS, type PicId } from '@/components/wall/pics';

const ROOT = process.cwd();
function readJSON<T>(rel: string, fallback?: T): T {
  const file = path.join(ROOT, rel);
  if (!fs.existsSync(file)) {
    if (fallback !== undefined) return fallback;
    throw new Error(`Missing ${rel}. Run the pipeline step that produces it.`);
  }
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^﻿/, '')) as T;
}

export type Cta = { label: string; href: string };
export type Entrance = 'rise' | 'scatter' | 'drift' | 'punch' | 'blur' | 'depth';
export type Band = {
  id: string; range: [number, number]; lines: string[]; sub: string | null;
  entrance: Entrance; align: 'left' | 'right' | 'center'; ramp: number | null; depthLabel?: string;
};
/** Optional tuning for the procedural STRATA scene. Every field has a default in hero/path.ts. */
export type SceneConfig = {
  seed?: number;        // changes every random layout choice, deterministically
  plates?: number;      // strata slabs the camera falls through (before the quality tier trims them)
  hazeAt?: number;      // scroll progress of the haze beat (default 0.5)
  hazeWidth?: number;   // how wide the beat is in progress units (default 0.09)
  decelFrom?: number;   // progress where the descent starts to settle (default 0.72)
  fog?: number;         // fog density multiplier, 0.5 to 1.6 (mood: calm is denser, intense is clearer; default 1)
  haze?: number;        // haze beat strength multiplier, 0.5 to 1.4 (default 1)
};
/** How much the rest of the page moves, matched to the hero. calm: whisper only. matched: the hero's vocabulary
 *  everywhere (traces, slab sweeps, hero-style entrances). bold: matched with larger amplitude and pointer response. */
export type MotionTier = 'calm' | 'matched' | 'bold';
/** The instant-proof element for the person's role. event-pipeline: an in-browser simulation of a real project's
 *  delivery state machine (see creative-direction/references/role-proof.md). Every rule comes from the repo. */
export type ProofSpec = {
  kind: 'event-pipeline';
  project: string;            // slug of the flagship whose rules this simulates
  kicker: string; heading: string; intro: string;
  stages: { id: 'api' | 'outbox' | 'worker' | 'queue' | 'dispatcher' | 'receiver'; label: string; note: string }[];
  rules: { baseDelayMs: number; maxDelayMs: number; maxAttempts: number; replayExtraAttempts: number; source: 'repo' | 'you-said' };
  controls: { send: string; duplicate: string; receiverUp: string; receiverDown: string; replay: string; reset: string };
  states: { events: string; outbox: string; pending: string; inFlight: string; completed: string; failed: string; deadLetter: string };
  log: Record<'accepted' | 'duplicate' | 'outbox' | 'claimed' | 'enqueued' | 'posting' | 'delivered' | 'failed' | 'retry' | 'deadLetter' | 'replay' | 'receiverUp' | 'receiverDown' | 'idle', string>;
  disclaimer: string;
};
export type Section = { kicker?: string; // optional: leave it out unless it says something the heading does not
  heading: string; body?: string[] };
/** A contact action that works without a mail client: a link (LinkedIn, GitHub, a PDF, a webmail compose URL, mailto) or a copy button. */
export type ContactAction =
  | { kind: 'link'; label: string; href: string }
  | { kind: 'copy'; label: string; value: string; copiedLabel: string };
/** Optional skills section: plain grouped text from the resume (no bars, no logos). */
/** `makes`: projects that generate this technology for others instead of using it themselves. */
export type SkillItem = string | { name: string; in?: string[]; makes?: string[] };
export type SkillsSection = {
  kicker?: string; heading: string; note?: string; source: 'resume' | 'you-said';
  /** `map` (an interactive architecture map, the recommendation) or `rows` (plain grouped text). */
  style?: 'map' | 'rows';
  hub?: string; // the label at the centre of the map (the role)
  /** `items[].in` lists flagship slugs whose repo shows that technology (tagged from the code, never guessed). */
  groups: { name: string; items: SkillItem[] }[];
};
/** Which world the page lives in. Absent means the built-in STRATA descent with all its trimmings. Any other id
 *  starts clean: no contour backdrop, no margin traces, no readout, unless the theme asks for them. */
export type ThemeReadout = {
  word: string;                             // "depth" gives "depth 02 / logic"
  stops: { id: string; label: string }[];   // in page order; id matches data-depth or a band's depthLabel
  rail?: string | null;                     // the faint line on wide screens, for example "at Portfolio.render"
};
export type ThemeSpec = {
  id: string;                               // `descent` or a kebab-case name for a custom scene
  scope?: 'hero' | 'page';                  // page: one fixed scene behind every section
  backdrop?: 'contours' | 'none';
  traces?: boolean;
  readout?: ThemeReadout | null;
};
export type Site = {
  version: 1;
  theme?: ThemeSpec;
  meta: { title: string; description: string; locale: string };
  person: { name: string; role: string; email?: string };
  tokens: Record<'canvas' | 'panel' | 'text' | 'textSecondary' | 'line' | 'accent' | 'accentAlt' | 'scrim', string>;
  /** The same tokens for the light theme (the switch in the header). */
  tokensLight: Site['tokens'] & { /** Large shapes may be brighter than accent text has to be. */ shape?: string };
  fonts: Record<'display' | 'body' | 'mono', { family: string; weights: number[] }>;
  /** Project cards: `core-sample` (vertical language cylinder, hold to extract) or `bar` (plain card with a slim language bar). */
  cards?: { style: 'core-sample' | 'bar' };
  motion?: { tier: MotionTier };
  proof?: ProofSpec | null;
  /** The download button. It shows only while the PDF at `href` (for example /Name_Resume.pdf) is in public/. */
  resume?: { label: string; href: string } | null;
  /** The name the wall writes: `word` breaks, and comes back with `extra` in the accent colour (may be left out). */
  wall?: { word: string; extra?: string | null };
  hero: {
    heightVh: number; bands: Band[]; scene?: SceneConfig;
    settle: { headline: string; sub: string | null; cta: Cta };
    static: { headline: string; sub: string | null; cta: Cta };
  };
  sections: {
    core: Section & { portraitAlt: string };
    work: Section;
    experience: Section & { items: { org: string; role: string; period: string; points: string[]; source: string; /** the picture beside it */ pic?: PicId }[] };
    skills?: SkillsSection;
    /** Optional. `figure` is written by the wall beside the reason ("696"); with `before` it turns from the old figure
     *  to the new one. Decorative, so the same number must also be in `body`. */
    why?: Section & { reasons: { figure: string; before?: string; heading: string; body: string; link?: Cta }[];
      /** Optional last reason: the tools the person works with, beside the build loop. */
      tools?: { heading: string; body: string; source: Source; items: { name: string; text: string; link?: Cta }[] } | null } | null;
    contact: Section & { cta: Cta; success: string | null; address?: string; actions?: ContactAction[] };
  };
  footer: { line: string; links: { label: string; href: string }[] };
};

export type Source = 'repo' | 'you-said' | 'measured' | 'resume';
export type Project = {
  slug: string; repo: string | null; title: string; oneLiner: string; flagship: boolean;
  links: { live: string | null; repo: string | null };
  media: { id: string; alt: string; kind: 'image' | 'video' }[];
  selfReportedStack: { name: string }[] | null;
  /** The picture the wall performs for this project (PICS in components/wall/pics.ts). */
  pic?: PicId;
  caseStudy: null | {
    interface: { summary: string; audience: string };
    logic: {
      architecture: { nodes: { id: string; label: string; layer: number }[]; edges: { from: string; to: string; label?: string }[] };
      decisions: { decision: string; alternatives: string[]; why: string; cost: string; source: Source }[];
    };
    memory: { dataModel: string; stateFlow: string; source: Source };
    metal: { infra: string; performance: string; source: Source; hardestBug?: { symptom: string; rootCause: string; fix: string; source: Source } };
    core: { outcomes: { claim: string; value: string; source: Source; evidence?: string }[]; retrospective: string };
    code: { path: string; commit: string; lang: string; startLine: number; endLine: number; snippet: string; why: string }[];
  };
};

export type StrataRow = { name: string; bytes?: number; pct: number; members?: string[] };
export type Snapshot = {
  version: 1; fetchedAt: string;
  user: { login: string; publicRepos: number; source: string } | null;
  repos: Record<string, { source: string; htmlUrl: string; description: string | null; languagesSource: string; strata: StrataRow[]; unavailable?: boolean }>;
};

export type ImageSet = { base: string; widths: number[]; formats: ('avif' | 'webp' | 'jpg')[]; width: number; height: number };
export type Manifest = {
  version: 1;
  heroMode: 'procedural' | 'video' | 'still' | 'css';
  hero: null | { video: { src: string; width: number; bytes: number; duration: number }[]; poster: ImageSet | null; ending: ImageSet | null };
  /** drawn: the wall draws it from public/media/portrait/tone.webp. ready: the untouched photo. */
  portrait: ({ status: 'ready'; ssimMin: number } & ImageSet) | { status: 'pending' | 'drawn' };
  images: (ImageSet & { id: string })[];
  videos: { id: string; src: string; poster: string | null; bytes: number }[];
};

export const getSite = () => readJSON<Site>('content/site.json');
export const getProjects = () => readJSON<{ version: 1; projects: Project[] }>('content/projects.json').projects;
export const getSnapshot = () => readJSON<Snapshot>('data/github.snapshot.json', { version: 1, fetchedAt: '', user: null, repos: {} });
export const getManifest = () =>
  readJSON<Manifest>('.portfolio/asset-manifest.json', { version: 1, heroMode: 'css', hero: null, portrait: { status: 'pending' }, images: [], videos: [] });

const STRATA_READOUT: ThemeReadout = {
  word: 'depth',
  stops: ['surface', 'interface', 'logic', 'memory', 'metal', 'core', 'bedrock'].map(id => ({ id, label: id })),
  rail: 'at Portfolio.render',
};
/** The theme with its defaults filled in. */
export function themeOf(site: Site) {
  const t = site.theme ?? { id: 'descent' };
  const strata = t.id === 'descent';
  return {
    id: t.id,
    strata,
    backdrop: t.backdrop ?? (strata ? 'contours' : 'none'),
    traces: t.traces ?? strata,
    readout: t.readout === undefined ? (strata ? STRATA_READOUT : null) : t.readout,
  };
}

export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

/** Strata for a project: verified from the snapshot, or self-reported (equal shares, flagged), or none. */
export function strataFor(p: Project, snap: Snapshot) {
  const r = p.repo ? snap.repos[p.repo] : undefined;
  if (r && !r.unavailable && r.strata.length) {
    return { kind: 'verified' as const, rows: r.strata, asOf: snap.fetchedAt.slice(0, 10), source: r.languagesSource, repo: p.repo! };
  }
  if (p.selfReportedStack?.length) {
    return { kind: 'self-reported' as const, rows: p.selfReportedStack.map(s => ({ name: s.name, pct: 0 })), asOf: null, source: null, repo: p.repo };
  }
  return { kind: 'none' as const, rows: [], asOf: null, source: null, repo: p.repo };
}
export type Strata = ReturnType<typeof strataFor>;

const hexToRgb = (hex: string): [number, number, number] => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];
const mixRgb = (a: [number, number, number], b: [number, number, number], t: number): [number, number, number] => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/** The wall's colours, derived from the site tokens as 0..1 triplets (plain data, safe for a client component). */
export function wallColors(tokens: Site['tokens'], shape = tokens.accent, light = false) {
  const bg = hexToRgb(tokens.canvas), cream = hexToRgb(tokens.accentAlt), hot = hexToRgb(shape);
  return { bg, off: mixRgb(bg, cream, 0.075), cream, hot, dim: mixRgb(bg, hot, 0.17),
    /** The portrait's four inks, dark to light (scripts/portrait-discs.py mixes the same ones). */ ink: light ? [cream, mixRgb(cream, hot, 0.55), hot, bg] : [bg, mixRgb(bg, hot, 0.31), hot, cream] };
}

/** Both sets of wall colours. In the light theme the big accent shapes can be brighter than accent text has to be. */
export const lightShape = (site: Site) => site.tokensLight.shape ?? site.tokensLight.accent;
export const wallThemes = (site: Site) => ({ dark: wallColors(site.tokens), light: wallColors(site.tokensLight, lightShape(site), true) });

/** "WORD|EXTRA" for the wall. Without `wall` in site.json it is the first word of the person's name. */
export const wallName = (site: Site) => `${site.wall?.word ?? site.person.name.split(' ')[0]}|${site.wall?.extra ?? ''}`.toUpperCase();
export const initialsOf = (site: Site) => site.person.name.split(/\s+/).map(w => w[0]).filter(c => /[a-z]/i.test(c)).slice(0, 2).join('').toUpperCase();

/** The project's picture. The names are checked here so that a typo stops the build instead of leaving a gap. */
export function picFor(p: Project): PicId {
  const id = p.pic ?? 'loop';
  if (!(id in PICS)) throw new Error(`projects.json: "${p.slug}" has pic "${id}", which is not in components/wall/pics.ts`);
  return id;
}

/** The resume, once a PDF meant for the public is in public/. Until then no link is rendered anywhere. */
export const resumeOf = (site: Site) => (site.resume && fs.existsSync(path.join(ROOT, 'public', site.resume.href)) ? site.resume : null);

export const imageById = (m: Manifest, id: string) => m.images.find(i => i.id === id) ?? null;
export const videoById = (m: Manifest, id: string) => m.videos.find(v => v.id === id) ?? null;

/** Every skill with the projects that use it (in) or generate it for others (makes). */
export const skillRows = (site: Site) => (site.sections.skills?.groups ?? []).flatMap(g => g.items).map(it => (typeof it === 'string' ? { name: it, in: [], makes: [] } : { name: it.name, in: it.in ?? [], makes: it.makes ?? [] }));
