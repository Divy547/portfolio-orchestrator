'use client';
// The procedural STRATA hero (the default): a WebGL scene scrubbed by scroll, no video anywhere.
// Server renders the poster image behind the captions (that is the LCP element). After first paint the
// scene chunk loads lazily. The static hero takes over for reduced motion (CSS, and live in JS), no WebGL,
// Save-Data, a lost GL context, or a device that is still too slow at the lowest quality tier.
import dynamic from 'next/dynamic';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Band, ImageSet, SceneColors, SceneConfig } from '@/lib/content';
import { PROC_MOTION_OK, pickTier, prefersSaveData, webglSupported, type Tier } from '@/lib/gates';
import { createBandDriver, sectionProgress } from '@/lib/bands';
import { HeroStatic, StageBands, settleStartOf, type HeroCopy } from './HeroParts';
import { Picture } from './Picture';
import { StrataField } from './StrataField';
import type { Lane, SceneApi } from './hero/HeroScene';

const HeroScene = dynamic(() => import('./hero/HeroScene'), { ssr: false });

type Props = {
  heightVh: number;
  bands: Band[];
  settle: HeroCopy;
  staticCopy: HeroCopy;
  poster: ImageSet | null;
  ending: ImageSet | null;
  scene?: SceneConfig;
  colors: SceneColors;
};

export function ProceduralHero({ heightVh, bands, settle, staticCopy, poster, ending, scene, colors }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const progressRef = useRef(0);
  const ambientRef = useRef(false);
  const apiRef = useRef<SceneApi | null>(null);
  const laneRef = useRef<Lane>({ cx: 0.24, cy: 0.5, rx: 0.34, ry: 0.55, amt: 0 });
  const [forced, setForced] = useState(false);   // static hero forced by JS (no WebGL, save-data, too slow, context lost)
  const [mounted, setMounted] = useState(false); // scene chunk requested
  const [ready, setReady] = useState(false);
  const [tier, setTier] = useState<Tier>('medium');
  const staticImage = ending ?? poster;
  const qa = typeof window !== 'undefined' && (window as unknown as { __HERO_QA__?: boolean }).__HERO_QA__ === true;

  useEffect(() => {
    const section = sectionRef.current;
    const scrub = section?.querySelector<HTMLElement>('.hero-scrub');
    const stage = section?.querySelector<HTMLElement>('.stage');
    if (!section || !scrub || !stage) return;
    const ctrl = new AbortController();
    const { signal } = ctrl;
    const driver = createBandDriver(stage);
    const rm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let target = 0, shown = 0, rafId: number | null = null, lastTick = 0;
    const loadT = 1; // band one is already painted by the server HTML: no load ramp (it would blink the headline)
    let onScreen = true, armed = false, armCtrl: AbortController | null = null;

    // dt-normalised lerp shared by the captions and the scene; rests when converged.
    const tick = (now: number) => {
      const dt = Math.min(100, now - (lastTick || now));
      lastTick = now;
      shown += (target - shown) * (1 - Math.pow(1 - 0.16, dt / 16.667));
      const converged = Math.abs(target - shown) < 0.0005;
      if (converged) shown = target;
      progressRef.current = shown;
      setLane(driver.update(shown, loadT));
      apiRef.current?.invalidate();
      if (converged) { rafId = null; lastTick = 0; }
      else rafId = requestAnimationFrame(tick);
    };
    // Only work while the hero is on screen: off-screen scrolling must never drive a WebGL frame.
    const kick = () => { if (rafId === null && armed && onScreen) rafId = requestAnimationFrame(tick); };
    const setLane = (a: ReturnType<typeof driver.update>) => {
      const l = laneRef.current;
      if (!a) { l.amt = 0; return; }
      l.amt = a.op;
      if (a.settle) { l.cx = 0.5; l.cy = 0.3; l.rx = 0.4; l.ry = 0.3; } // settle: headline sits in the sky above the core
      else if (a.side === 'right') { l.cx = 0.74; l.cy = 0.5; l.rx = 0.42; l.ry = 0.58; }
      else if (a.side === 'left') { l.cx = 0.26; l.cy = 0.5; l.rx = 0.42; l.ry = 0.58; }
      else { l.cx = 0.5; l.cy = 0.5; l.rx = 0.4; l.ry = 0.4; }
    };
    const onScroll = () => {
      // Geometry, not the IntersectionObserver: it fires a frame or more late, and a WebGL frame in flight while the
      // visitor has already scrolled past the hero is wasted work.
      const r = scrub.getBoundingClientRect();
      onScreen = r.bottom > -100 && r.top < window.innerHeight + 100;
      syncAmbient();
      if (onScreen) { target = sectionProgress(scrub); kick(); }
    };
    const ambientOk = () => armed && onScreen && !document.hidden;
    const syncAmbient = () => { ambientRef.current = ambientOk(); if (ambientRef.current) apiRef.current?.invalidate(); };

    const arm = () => {
      if (armed) return;
      armed = true;
      setTier(pickTier());
      window.addEventListener('scroll', onScroll, { passive: true });
      driver.reset();
      target = shown = sectionProgress(scrub);
      progressRef.current = shown;
      setLane(driver.update(shown, loadT));
      kick();
      // The poster is the scene's first frame, so nothing visible changes when the scene takes over. Load and
      // compile it on the first sign of life (scroll, pointer, touch, key) or after 6 seconds, never in the
      // critical path: the page is interactive and the LCP image is painted long before any GL work starts.
      armCtrl = new AbortController();
      const go = () => { armCtrl?.abort(); window.clearTimeout(mountTimer); setMounted(true); };
      const mountTimer = window.setTimeout(go, 6000);
      for (const ev of ['scroll', 'wheel', 'pointerdown', 'pointermove', 'touchstart', 'keydown']) window.addEventListener(ev, go, { passive: true, once: true, signal: armCtrl.signal });
      armCtrl.signal.addEventListener('abort', () => window.clearTimeout(mountTimer));
      syncAmbient();
    };
    const disarm = () => {
      if (!armed) return;
      armed = false;
      window.removeEventListener('scroll', onScroll);
      armCtrl?.abort();
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; lastTick = 0; }
      setMounted(false); setReady(false);
      syncAmbient();
    };
    // Live gate: re-evaluated on every reduced-motion flip, in both directions.
    const apply = () => {
      const ok = !rm.matches && webglSupported() && !prefersSaveData();
      if (ok) { setForced(false); arm(); } else { setForced(true); disarm(); }
    };
    rm.addEventListener('change', apply, { signal });
    window.addEventListener('resize', onScroll, { passive: true, signal });
    document.addEventListener('visibilitychange', syncAmbient, { signal });
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; syncAmbient(); if (onScreen) onScroll(); }, { rootMargin: '100px 0px' });
    io.observe(scrub);
    apply();

    return () => { ctrl.abort(); disarm(); io.disconnect(); ambientRef.current = false; };
  }, []);

  const fallBack = () => { setForced(true); setMounted(false); setReady(false); ambientRef.current = false; };

  return (
    <section ref={sectionRef} className="hero" data-mode="procedural" data-force-static={forced ? 'true' : 'false'} aria-label="Introduction" style={{ '--hero-h': `${heightVh}vh` } as CSSProperties}>
      <HeroStatic copy={staticCopy} image={staticImage} lazy />

      <div className="hero-scrub">
        <div className={`stage${ready ? ' scene-ready' : ''}`}>
          {poster
            ? <Picture set={poster} alt="" className="poster" priority media={PROC_MOTION_OK} imgClassName="cover" />
            : <StrataField className="cover poster-css" seed={7} />}
          <div className="scene-slot" aria-hidden="true">
            {mounted && !forced ? (
              <HeroScene
                progressRef={progressRef}
                ambientRef={ambientRef}
                apiRef={apiRef}
                laneRef={laneRef}
                tier={tier}
                scene={scene}
                colors={colors}
                qa={qa}
                onReady={() => setReady(true)}
                onFail={fallBack}
                onSlow={next => { if (next) setTier(next); else fallBack(); }}
              />
            ) : null}
          </div>
          <div className="scrim" aria-hidden="true" />
          <StageBands bands={bands} settle={settle} settleStart={settleStartOf(bands)} />
        </div>
      </div>
    </section>
  );
}
