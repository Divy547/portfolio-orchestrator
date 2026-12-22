'use client';
// The small position readout in the nav and the faint rail on wide screens. The words come from the theme
// (content.ts themeOf): STRATA reads "depth 02 / logic"; another theme names its own stops or has no readout.
// Updates at most 10 times a second and only when the stop changes (delta-gated DOM writes).
import { useEffect, useRef } from 'react';
import type { ThemeReadout } from '@/lib/content';

export function DepthReadout({ readout: { word, stops, rail } }: { readout: ThemeReadout }) {
  const readoutRef = useRef<HTMLSpanElement>(null);
  const railRef = useRef<HTMLSpanElement>(null);
  const text = (i: number) => `${word} ${String(i).padStart(2, '0')} / ${stops[i]?.label ?? ''}`;
  const railText = (i: number) => `${rail} (${stops[i]?.label ?? ''}:${i})`;
  useEffect(() => {
    let current = 0, lastWrite = 0, timer: number | null = null, queued = 0;
    const write = () => {
      timer = null;
      if (queued === current) return;
      current = queued; lastWrite = performance.now();
      if (readoutRef.current) readoutRef.current.textContent = text(current);
      if (railRef.current) railRef.current.textContent = railText(current);
    };
    const onDepth = (e: Event) => {
      const i = stops.findIndex(s => s.id === (e as CustomEvent<string>).detail);
      if (i < 0) return; // not one of this theme's stops
      queued = i;
      const wait = 100 - (performance.now() - lastWrite);
      if (wait <= 0) write();
      else if (timer === null) timer = window.setTimeout(write, wait);
    };
    window.addEventListener('strata:depth', onDepth);
    return () => { window.removeEventListener('strata:depth', onDepth); if (timer !== null) clearTimeout(timer); };
    // The theme is build-time data: it never changes while the page is open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <>
      <span ref={readoutRef} className="depth mono" aria-hidden="true">{text(0)}</span>
      {rail ? <span ref={railRef} className="rail mono" aria-hidden="true">{railText(0)}</span> : null}
    </>
  );
}
