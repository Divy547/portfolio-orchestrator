'use client';
// The mono depth readout in the nav and the faint stack-trace rail. Updates at most 10 times a
// second and only when the label changes (delta-gated DOM writes).
import { useEffect, useRef } from 'react';

const LAYERS = ['surface', 'interface', 'logic', 'memory', 'metal', 'core', 'bedrock'];

export function DepthReadout() {
  const readout = useRef<HTMLSpanElement>(null);
  const rail = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let current = '', lastWrite = 0, timer: number | null = null, queued = '';
    const write = () => {
      timer = null;
      if (queued === current) return;
      current = queued; lastWrite = performance.now();
      const idx = Math.max(0, LAYERS.indexOf(current));
      if (readout.current) readout.current.textContent = `depth ${String(idx).padStart(2, '0')} / ${current}`;
      if (rail.current) rail.current.textContent = `at Portfolio.render (${current}:${idx})`;
    };
    const onDepth = (e: Event) => {
      queued = String((e as CustomEvent<string>).detail || 'surface');
      const wait = 100 - (performance.now() - lastWrite);
      if (wait <= 0) write();
      else if (timer === null) timer = window.setTimeout(write, wait);
    };
    window.addEventListener('strata:depth', onDepth);
    return () => { window.removeEventListener('strata:depth', onDepth); if (timer !== null) clearTimeout(timer); };
  }, []);
  return (
    <>
      <span ref={readout} className="depth mono" aria-hidden="true">depth 00 / surface</span>
      <span ref={rail} className="rail mono" aria-hidden="true">at Portfolio.render (surface:0)</span>
    </>
  );
}
