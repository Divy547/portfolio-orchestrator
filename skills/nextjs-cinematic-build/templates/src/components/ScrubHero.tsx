'use client';
// The video-scrubbed hero (used when the hero is a rendered video: an external clip or Higgsfield).
// Engine rules (see references/scroll-engine.md): Blob-streamed video behind an honest ring with a
// watchdog, dt-normalised lerp in a rAF loop that rests, gated seeks with a deadlock escape,
// delta-gated DOM writes, bands paced in scroll progress, live static-hero gates.
// SSR renders both the static hero and the scrub stage; CSS gates decide which shows, JS only upgrades.
import { useEffect, useRef, type CSSProperties } from 'react';
import { HERO_GATES, HERO_GATE_MEDIA } from '@/lib/gates';
import type { Band, ImageSet, Manifest } from '@/lib/content';
import { clamp, createBandDriver, sectionProgress } from '@/lib/bands';
import { HeroStatic, StageBands, settleStartOf, type HeroCopy } from './HeroParts';
import { Picture } from './Picture';

type Props = {
  mode: Manifest['heroMode'];
  heightVh: number;
  bands: Band[];
  settle: HeroCopy;
  staticCopy: HeroCopy;
  videos: { src: string; width: number; bytes: number }[];
  poster: ImageSet | null;
  ending: ImageSet | null;
};

export function ScrubHero({ mode, heightVh, bands, settle, staticCopy, videos, poster, ending }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const ringRef = useRef<SVGSVGElement>(null);
  const scrubbing = mode === 'video' && videos.length > 0;
  const staticImage = ending ?? poster;

  useEffect(() => {
    if (!scrubbing) return;
    const section = sectionRef.current, stage = stageRef.current, video = videoRef.current, ring = ringRef.current;
    const scrub = section?.querySelector<HTMLElement>('.hero-scrub');
    if (!section || !stage || !video || !scrub) return;

    const ctrl = new AbortController();
    const { signal } = ctrl;
    const driver = createBandDriver(stage);
    let target = 0, shown = 0, rafId: number | null = null, lastTick = 0;
    let onScreen = true, scrubOn = false, initDone = false, fetchStarted = false;
    let seekBusy = false, pending: number | null = null;
    let loadT = 0, loadStart = 0;
    let objectUrl: string | null = null;

    // Gated seeks: never write currentTime while a seek is in flight; coalesce to the newest target.
    const requestSeek = (t: number) => {
      if (!video.duration || !Number.isFinite(video.duration)) return;
      if (seekBusy) { pending = t; return; }
      seekBusy = true;
      video.currentTime = t;
    };
    video.addEventListener('seeked', () => {
      seekBusy = false;
      if (pending !== null) { const t = pending; pending = null; requestSeek(t); }
    }, { signal });
    video.addEventListener('error', () => { seekBusy = false; pending = null; fail(); }, { signal }); // the deadlock escape

    // dt-normalised lerp: identical feel at 60Hz and 120Hz. The loop rests when converged.
    const tick = (now: number) => {
      const dt = Math.min(100, now - (lastTick || now));
      lastTick = now;
      shown += (target - shown) * (1 - Math.pow(1 - 0.16, dt / 16.667));
      if (loadT < 1) { if (!loadStart) loadStart = now; loadT = clamp((now - loadStart) / 900, 0, 1); }
      const converged = Math.abs(target - shown) < 0.0005;
      if (converged) shown = target;
      requestSeek(shown * video.duration);
      driver.update(shown, loadT);
      if (converged && loadT >= 1) { rafId = null; lastTick = 0; }
      else rafId = requestAnimationFrame(tick);
    };
    const kick = () => { if (rafId === null && onScreen && scrubOn) rafId = requestAnimationFrame(tick); };
    const onScroll = () => { target = sectionProgress(scrub); kick(); };

    const fail = () => { stage.classList.add('video-failed'); }; // still poster + captions carry the journey

    const pickVideo = () => {
      const want = window.innerWidth * Math.min(window.devicePixelRatio || 1, 2);
      const sorted = [...videos].sort((x, y) => x.width - y.width);
      return sorted.find(v => v.width >= want * 0.9) ?? sorted[sorted.length - 1];
    };

    const loadBlob = async () => {
      if (fetchStarted) return;
      fetchStarted = true;
      const v = pickVideo();
      const fetchCtrl = new AbortController();
      const abortFetch = () => fetchCtrl.abort();
      signal.addEventListener('abort', abortFetch);
      let watchdog = window.setTimeout(abortFetch, 20000); // 20s with no progress aborts into the still fallback
      try {
        const res = await fetch(v.src, { signal: fetchCtrl.signal, priority: 'low' } as RequestInit);
        if (!res.ok || !res.body) throw new Error(`hero video HTTP ${res.status}`);
        const total = Number(res.headers.get('Content-Length')) || v.bytes;
        const reader = res.body.getReader();
        const chunks: Uint8Array[] = [];
        let got = 0, lastRing = 0;
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          window.clearTimeout(watchdog);
          watchdog = window.setTimeout(abortFetch, 20000);
          chunks.push(value);
          got += value.length;
          const frac = Math.min(1, got / total);
          const t = performance.now();
          if (t - lastRing > 100 || frac === 1) { lastRing = t; ring?.style.setProperty('--ld', String(Math.round(126 * (1 - frac)))); }
        }
        window.clearTimeout(watchdog);
        ring?.style.setProperty('--ld', '0');
        objectUrl = URL.createObjectURL(new Blob(chunks as BlobPart[], { type: 'video/mp4' }));
        video.src = objectUrl;
        video.load();
        video.addEventListener('canplay', () => {
          requestSeek(sectionProgress(scrub) * video.duration);
          stage.classList.add('video-ready');
        }, { once: true, signal });
      } catch {
        window.clearTimeout(watchdog);
        if (!signal.aborted) fail();
      }
    };

    // The poster wins the bandwidth race: start the Blob only once the poster is in (or failed, or 4s passed).
    const initHero = () => {
      const img = stage.querySelector<HTMLImageElement>('.poster img');
      if (!img || img.complete) { void loadBlob(); return; }
      img.addEventListener('load', () => void loadBlob(), { once: true, signal });
      img.addEventListener('error', () => void loadBlob(), { once: true, signal });
      const safety = window.setTimeout(() => void loadBlob(), 4000);
      signal.addEventListener('abort', () => window.clearTimeout(safety));
    };

    const enable = () => {
      if (scrubOn) return;
      scrubOn = true;
      if (!initDone) { initDone = true; initHero(); }
      window.addEventListener('scroll', onScroll, { passive: true });
      driver.reset(); // reset caches so stale styles get rewritten
      target = shown = sectionProgress(scrub);
      driver.update(shown, loadT);
      requestSeek(shown * video.duration); // re-seek to the current position, never a stale frame
      kick();
    };
    const disable = () => {
      if (!scrubOn) return;
      scrubOn = false;
      window.removeEventListener('scroll', onScroll);
      if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; lastTick = 0; }
    };

    // Live gates: rotation, resize and reduced-motion flips re-arm or disarm the scrub.
    const mqls = HERO_GATES.map(q => window.matchMedia(q));
    const apply = () => (mqls.some(m => m.matches) ? disable() : enable());
    mqls.forEach(m => m.addEventListener('change', apply, { signal }));
    window.addEventListener('resize', onScroll, { passive: true, signal });
    const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) onScroll(); }, { rootMargin: '100px 0px' });
    io.observe(scrub);
    apply();

    return () => {
      ctrl.abort();
      disable();
      io.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [scrubbing, videos]);

  return (
    <section ref={sectionRef} className="hero" data-mode={scrubbing ? 'video' : mode === 'video' ? 'still' : mode} aria-label="Introduction" style={{ '--hero-h': `${heightVh}vh` } as CSSProperties}>
      <HeroStatic copy={staticCopy} image={mode === 'css' ? null : staticImage} media={scrubbing ? HERO_GATE_MEDIA : undefined} />

      {scrubbing ? (
        <div className="hero-scrub">
          <div ref={stageRef} className="stage">
            {poster ? <Picture set={poster} alt="" className="poster" imgClassName="cover" /> : null}
            <video ref={videoRef} className="video" muted playsInline preload="none" aria-hidden="true" tabIndex={-1} />
            <div className="scrim" aria-hidden="true" />
            <StageBands bands={bands} settle={settle} settleStart={settleStartOf(bands)} />
            <svg ref={ringRef} className="ring" viewBox="0 0 48 48" aria-hidden="true">
              <circle cx="24" cy="24" r="20" fill="none" stroke="currentColor" strokeWidth="3" strokeDasharray="126" />
            </svg>
            <span className="chevron" aria-hidden="true" />
          </div>
        </div>
      ) : null}
    </section>
  );
}
