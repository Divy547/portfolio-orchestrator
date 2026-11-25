'use client';
// The procedural STRATA hero: a camera falls straight down a shaft of glowing strata and comes to rest
// above a core. The whole picture is a pure function of scroll progress (plus a slow ambient clock), so it
// scrubs forwards and backwards exactly like footage, with zero video download.
//
// Render policy: frameloop="demand". A frame is drawn only when the parent invalidates (scroll) or the
// ambient timer fires (at most ~30fps, only while the hero is on screen and the tab is visible).
// The scene is client-only and lazy-loaded; it is not part of the initial JS.
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef, type MutableRefObject } from 'react';
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CylinderGeometry, DoubleSide, IcosahedronGeometry,
  InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, Object3D, PlaneGeometry, Points, ShaderMaterial, Vector2, Vector3, Vector4,
} from 'three';
import type { SceneColors, SceneConfig } from '@/lib/content';
import type { Tier } from '@/lib/gates';
import { BOTTOM, CORE_Y, LOWER_TIER, QUALITY, SHAFT_R, TOP, bell, buildProfile, pitchAt, rng, type Quality } from './path';
import { CORE_FS, CORE_VS, HALO_FS, HALO_VS, HAZE_FS, HAZE_VS, PARTICLE_FS, PARTICLE_VS, PLATE_FS, PLATE_VS, WALL_FS, WALL_VS } from './shaders';

export type SceneApi = { invalidate: () => void };
/** Where the active caption sits, in 0..1 screen units (cy measured from the top); amt fades with the band. */
export type Lane = { cx: number; cy: number; rx: number; ry: number; amt: number };
type Ref<T> = MutableRefObject<T>;

export type HeroSceneProps = {
  progressRef: Ref<number>;           // scroll progress 0..1, written by the parent
  ambientRef: Ref<boolean>;           // true while the hero is on screen and the tab is visible
  apiRef: Ref<SceneApi | null>;       // the parent calls apiRef.current?.invalidate() on scroll
  laneRef: Ref<Lane>;                 // the calm lane for the active caption (the scene dims its own light there)
  tier: Tier;
  scene?: SceneConfig;
  colors: SceneColors;
  frozen?: boolean;                   // capture mode: fixed clock, one frame, no ambient loop
  qa?: boolean;                       // disable the performance guard (software GL in CI is slow by design)
  onReady: () => void;
  onFail: () => void;                 // context lost or unrecoverable
  onSlow: (next: Tier | null) => void; // sustained slow frames: the tier to drop to, or null to give up
};

const v3 = (c: [number, number, number]) => new Vector3(c[0], c[1], c[2]);
type Uniforms = Record<string, { value: unknown }>;

function World({ progressRef, ambientRef, apiRef, laneRef, tier, scene = {}, colors, frozen, qa, onReady, onSlow }: HeroSceneProps) {
  const { scene: root, camera, invalidate, size, gl } = useThree();
  const q: Quality = QUALITY[tier];
  const seed = scene.seed ?? 7;
  const plateCount = Math.min(q.plates, scene.plates ?? q.plates);
  const hazeAt = scene.hazeAt ?? 0.5;
  const hazeWidth = scene.hazeWidth ?? 0.09;
  const profile = useMemo(() => buildProfile(scene.decelFrom ?? 0.72), [scene.decelFrom]);
  const U = useMemo<Uniforms>(() => ({
    uTime: { value: 0 }, uProgress: { value: 0 }, uHaze: { value: 0 }, uAspect: { value: 1 },
    uCoreY: { value: CORE_Y }, uFogDensity: { value: 0.013 * (scene.fog ?? 1) }, uPx: { value: 1 },
    uRes: { value: new Vector2(1, 1) }, uLane: { value: new Vector4(0.24, 0.5, 0.34, 0.55) }, uLaneAmt: { value: 0 },
    uViolet: { value: v3(colors.violet) }, uGold: { value: v3(colors.gold) }, uDeep: { value: v3(colors.deep) }, uFog: { value: v3(colors.fog) },
  }), [colors, scene.fog]);
  const res = useMemo(() => new Vector2(), []);
  const run = useRef({ frames: 0, ready: false, built: false, timer: 0, t: 0, samples: [] as number[], slowFired: false });

  useEffect(() => {
    apiRef.current = { invalidate };
    return () => { apiRef.current = null; };
  }, [apiRef, invalidate]);

  // Build the world once per tier/seed; dispose everything on unmount.
  useEffect(() => {
    const objects: Object3D[] = [];
    const disposables: { dispose: () => void }[] = [];
    const defines = { OCT: q.octaves };
    const mat = (vertexShader: string, fragmentShader: string, extra: Uniforms = {}, opts: Partial<ShaderMaterial> = {}) => {
      const m = new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...extra }, defines, ...opts });
      disposables.push(m);
      return m;
    };
    const geo = <T extends BufferGeometry>(g: T) => { disposables.push(g); return g; };
    const R = rng(seed * 9973 + 11);
    const span = TOP - (CORE_Y + 4);

    // Walls: one displaced cylinder carrying the sedimentary strata and circuit veins.
    const walls = new Mesh(
      geo(new CylinderGeometry(1, 1, span + 40, q.radial, q.height, true)),
      mat(WALL_VS, WALL_FS, { uR: { value: SHAFT_R } }, { side: DoubleSide }),
    );
    walls.position.y = (TOP + CORE_Y) / 2;
    walls.frustumCulled = false;
    objects.push(walls);

    // Plates: slabs with a hole, spaced irregularly down the shaft.
    const plateGeo = geo(new PlaneGeometry(2, 2));
    const inner = new Float32Array(plateCount), pseed = new Float32Array(plateCount);
    const plates = new InstancedMesh(plateGeo, mat(PLATE_VS, PLATE_FS, { uOuter: { value: SHAFT_R * 1.3 } }, { side: DoubleSide }), plateCount);
    const m4 = new Matrix4();
    for (let i = 0; i < plateCount; i++) {
      const y = TOP - 5 - (i + 0.5 + (R() - 0.5) * 0.6) * ((span - 8) / plateCount);
      m4.makeRotationY(R() * Math.PI * 2).setPosition(0, y, 0);
      plates.setMatrixAt(i, m4);
      inner[i] = 2.7 + R() * 3.3;
      pseed[i] = R() * 20;
    }
    plateGeo.setAttribute('aInner', new InstancedBufferAttribute(inner, 1));
    plateGeo.setAttribute('aSeed', new InstancedBufferAttribute(pseed, 1));
    plates.instanceMatrix.needsUpdate = true;
    plates.frustumCulled = false;
    objects.push(plates);

    // Core and its halo.
    const core = new Mesh(geo(new IcosahedronGeometry(2.2, 4)), mat(CORE_VS, CORE_FS));
    core.position.set(0, CORE_Y, 0);
    const halo = new Mesh(geo(new PlaneGeometry(1, 1)), mat(HALO_VS, HALO_FS, { uSize: { value: 15 } }, { blending: AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
    halo.position.set(0, CORE_Y, 0);
    halo.renderOrder = 5;
    halo.frustumCulled = false;
    objects.push(core, halo);

    // Particles drifting through the shaft.
    const pg = geo(new BufferGeometry());
    const seeds = new Float32Array(q.particles * 4);
    for (let i = 0; i < seeds.length; i++) seeds[i] = R();
    pg.setAttribute('position', new BufferAttribute(new Float32Array(q.particles * 3), 3));
    pg.setAttribute('aSeed', new BufferAttribute(seeds, 4));
    const points = new Points(pg, mat(PARTICLE_VS, PARTICLE_FS, { uYmin: { value: CORE_Y - 4 }, uH: { value: span + 8 }, uRmax: { value: SHAFT_R * 0.82 }, uSize: { value: 1.6 } }, { blending: AdditiveBlending, depthWrite: false, transparent: true }));
    points.frustumCulled = false;
    points.renderOrder = 4;
    objects.push(points);

    // The haze beat.
    const haze = new Mesh(geo(new PlaneGeometry(2, 2)), mat(HAZE_VS, HAZE_FS, {}, { blending: AdditiveBlending, depthWrite: false, depthTest: false, transparent: true }));
    haze.frustumCulled = false;
    haze.renderOrder = 10;
    objects.push(haze);

    objects.forEach(o => root.add(o));
    const runState = run.current;
    let alive = true;
    // Compile the shaders without blocking the main thread (KHR_parallel_shader_compile), then draw the first frame.
    const finish = () => { if (!alive) return; runState.built = true; invalidate(); };
    if (typeof gl.compileAsync === 'function') gl.compileAsync(root, camera).then(finish, finish);
    else finish();
    return () => {
      alive = false;
      runState.built = false;
      objects.forEach(o => root.remove(o));
      disposables.forEach(d => d.dispose());
    };
  }, [root, camera, gl, invalidate, U, q, seed, plateCount]);

  useEffect(() => () => { window.clearTimeout(run.current.timer); }, []);

  useFrame((state, delta) => {
    const s = run.current;
    const p = progressRef.current;
    s.t = frozen ? 3.7 : s.t + Math.min(delta, 0.1);
    U.uTime.value = s.t;
    U.uProgress.value = p;
    U.uAspect.value = size.width / Math.max(1, size.height);
    U.uPx.value = state.gl.getPixelRatio();
    const buf = state.gl.getDrawingBufferSize(res);
    (U.uRes.value as Vector2).set(buf.x, buf.y);
    const lane = laneRef.current;
    (U.uLane.value as Vector4).set(lane.cx, lane.cy, lane.rx, lane.ry);
    U.uLaneAmt.value = lane.amt;
    U.uHaze.value = bell(p, hazeAt, hazeWidth) * 0.75 * (scene.haze ?? 1);

    // Camera: fall down the shaft; start angled toward the far wall, finish looking straight down.
    const k = Math.min(1, p / 0.85);
    const kk = k * k * (3 - 2 * k);
    camera.rotation.order = 'YXZ';
    camera.position.set(Math.sin(p * 8) * 0.45 * (1 - kk * 0.7), TOP + (BOTTOM - TOP) * profile(p), (3 + Math.cos(p * 6) * 0.3) * (1 - kk));
    camera.rotation.set(pitchAt(p), Math.sin(p * 5) * 0.03 * (1 - kk * 0.5), Math.sin(p * 7 + 1) * 0.02);

    if (!s.ready && s.built && ++s.frames >= 1) { s.ready = true; onReady(); } // first frame that contains the world
    if (frozen) return;

    // Performance guard: a slow median over 40 ambient frames drops one tier (or gives up on the lowest).
    if (!qa && ambientRef.current && delta < 0.25 && !s.slowFired) {
      s.samples.push(delta);
      if (s.samples.length >= 40) {
        const med = [...s.samples].sort((a, b) => a - b)[20];
        s.samples.length = 0;
        if (med > 0.058) { s.slowFired = true; onSlow(LOWER_TIER[tier]); }
      }
    }
    // Ambient clock: re-invalidate on a timer, only while visible.
    if (ambientRef.current && !document.hidden && !s.timer) {
      s.timer = window.setTimeout(() => { s.timer = 0; invalidate(); }, 33);
    }
  });

  return null;
}

export default function HeroScene(props: HeroSceneProps) {
  const q = QUALITY[props.tier];
  const deep = `rgb(${props.colors.fog.map(c => Math.round(c * 255)).join(',')})`;
  return (
    <Canvas
      key={props.tier}
      frameloop="demand"
      dpr={[1, q.dpr]}
      gl={{ antialias: q.aa, alpha: false, powerPreference: 'high-performance' }}
      camera={{ fov: 62, near: 0.1, far: 240, position: [0, TOP, 3] }}
      onCreated={({ gl }) => {
        gl.setClearColor(deep);
        gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); props.onFail(); });
      }}
    >
      <World {...props} />
    </Canvas>
  );
}
