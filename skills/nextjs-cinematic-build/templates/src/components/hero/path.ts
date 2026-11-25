// The camera journey and the quality tiers for the procedural STRATA scene. Pure functions, no three.js.
import type { Tier } from '@/lib/gates';

export const TOP = 48;        // camera start height
export const BOTTOM = -54;    // camera rest height (hovering above the core)
export const CORE_Y = -78;    // the glowing core
export const SHAFT_R = 7.5;   // wall radius of the shaft

const smooth = (e0: number, e1: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
};
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = smooth;
/** Camera pitch (radians; negative looks down). Angled at the start, straight down mid-fall, then tilted forward so the core rests low in frame. */
export function pitchAt(p: number) {
  const k = Math.min(1, p / 0.85);
  const kk = k * k * (3 - 2 * k);
  return mix(mix(-1.0, -1.5, kk), -1.3, smooth(0.82, 1, p));
}
export const bell = (p: number, at: number, width: number) => {
  const d = (p - at) / width;
  return Math.exp(-d * d);
};

/**
 * Scroll progress -> fraction of the descent covered. Speed eases in over the first 7 percent,
 * holds steady (so scrolling down reads as an even fall), then decelerates to a near-rest so the
 * page settles above the core. Built once as a lookup table (an integral of the speed profile).
 */
export function buildProfile(decelFrom = 0.72) {
  const N = 512;
  const cum = new Float32Array(N + 1);
  let s = 0;
  for (let i = 0; i <= N; i++) {
    const p = i / N;
    s += smooth(0, 0.07, p) * (1 - 0.96 * smooth(decelFrom, 1, p));
    cum[i] = s;
  }
  const total = cum[N];
  return (p: number) => {
    const x = Math.min(1, Math.max(0, p)) * N;
    const i = Math.min(N - 1, Math.floor(x));
    return (mix(cum[i], cum[i + 1], x - i)) / total;
  };
}

export function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export type Quality = { dpr: number; aa: boolean; octaves: number; particles: number; plates: number; radial: number; height: number };
export const QUALITY: Record<Tier, Quality> = {
  high: { dpr: 2, aa: true, octaves: 4, particles: 1400, plates: 16, radial: 128, height: 220 },
  medium: { dpr: 1.5, aa: false, octaves: 3, particles: 800, plates: 13, radial: 96, height: 160 },
  low: { dpr: 1, aa: false, octaves: 2, particles: 380, plates: 10, radial: 64, height: 110 },
};
export const LOWER_TIER: Record<Tier, Tier | null> = { high: 'medium', medium: 'low', low: null };
