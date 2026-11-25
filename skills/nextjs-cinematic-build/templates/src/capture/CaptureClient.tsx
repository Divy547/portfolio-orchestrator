'use client';
// Renders ONE frozen frame of the procedural scene at a fixed progress, full viewport, for the static
// hero images. Used only by scripts/capture-hero.mjs, which installs src/capture/page.tsx as a temporary
// route, builds, screenshots, then removes it again. It is never part of the shipped site.
import { useEffect, useRef, useState } from 'react';
import HeroScene, { type Lane, type SceneApi } from '@/components/hero/HeroScene';
import type { SceneColors, SceneConfig } from '@/lib/content';

declare global { interface Window { __HERO_READY__?: boolean } }

export function CaptureClient({ colors, scene }: { colors: SceneColors; scene?: SceneConfig }) {
  const progressRef = useRef(0);
  const ambientRef = useRef(false);
  const apiRef = useRef<SceneApi | null>(null);
  const laneRef = useRef<Lane>({ cx: 0.5, cy: 0.5, rx: 0.4, ry: 0.4, amt: 0 }); // captures are clean: no text lane
  const [go, setGo] = useState(false);

  useEffect(() => {
    const p = Number(new URLSearchParams(window.location.search).get('p') ?? 0);
    progressRef.current = Math.min(1, Math.max(0, Number.isFinite(p) ? p : 0));
    setGo(true);
  }, []);

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 1000, background: '#000' }}>
      {go ? (
        <HeroScene
          progressRef={progressRef}
          ambientRef={ambientRef}
          apiRef={apiRef}
          laneRef={laneRef}
          tier="high"
          scene={scene}
          colors={colors}
          frozen
          qa
          onReady={() => { requestAnimationFrame(() => requestAnimationFrame(() => { window.__HERO_READY__ = true; })); }}
          onFail={() => { window.__HERO_READY__ = false; }}
          onSlow={() => undefined}
        />
      ) : null}
    </div>
  );
}
