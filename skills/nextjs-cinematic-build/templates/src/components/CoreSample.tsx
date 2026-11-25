'use client';
// The signature element: a project's stack as a core sample, bands drawn ONLY from verified snapshot
// data (or hatched and labelled when self-reported). Flagships carry the one interaction: press and
// hold to extract the core. Progress builds while held, eases back if released early, never snaps.
// Keyboard: hold Space or Enter. Reduced motion: instant final state.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Strata } from '@/lib/content';

const HOLD_MS = 1100;
const RELEASE_MS = 700;

type Props = {
  slug: string; title: string; oneLiner: string; flagship: boolean;
  strata: Strata; href: string | null; links: { live: string | null; repo: string | null };
  headingLevel?: 'h2' | 'h3';
  variant?: 'core-sample' | 'bar';
};

export function CoreSample({ slug, title, oneLiner, flagship, strata, href, links, headingLevel = 'h3', variant = 'core-sample' }: Props) {
  const [extracted, setExtracted] = useState(false);
  const bodyRef = useRef<HTMLSpanElement>(null);
  const holding = useRef(false);
  const progress = useRef(0);
  const raf = useRef<number | null>(null);
  const last = useRef(0);
  const written = useRef(-1);
  const Heading = headingLevel;

  useEffect(() => {
    if (!flagship || variant === 'bar') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { if (mq.matches) { progress.current = 1; write(1); setExtracted(true); } };
    sync();
    mq.addEventListener('change', sync);
    return () => { mq.removeEventListener('change', sync); if (raf.current !== null) cancelAnimationFrame(raf.current); };
  }, [flagship, variant]);

  function write(p: number) {
    if (Math.abs(p - written.current) < 0.004 && p !== 1 && p !== 0) return;
    written.current = p;
    bodyRef.current?.style.setProperty('--p', p.toFixed(3));
  }
  function loop(now: number) {
    const dt = Math.min(200, now - (last.current || now)); // real elapsed time, so a janky frame does not stretch the hold
    last.current = now;
    let p = progress.current;
    p = holding.current ? p + dt / HOLD_MS : p - dt / RELEASE_MS;
    p = Math.min(1, Math.max(0, p));
    progress.current = p;
    write(p);
    if (p >= 1) { setExtracted(true); raf.current = null; last.current = 0; return; }
    if (!holding.current && p <= 0) { raf.current = null; last.current = 0; return; }
    raf.current = requestAnimationFrame(loop);
  }
  const start = () => { if (extracted) return; holding.current = true; if (raf.current === null) raf.current = requestAnimationFrame(loop); };
  const stop = () => { holding.current = false; if (!extracted && raf.current === null && progress.current > 0) raf.current = requestAnimationFrame(loop); };

  const rows = strata.rows;
  const selfReported = strata.kind === 'self-reported';

  if (variant === 'bar') {
    return (
      <article className={`project-card${flagship ? ' flagship' : ''}`} data-reveal="" id={`project-${slug}`}>
        <Heading className="core-title">{title}</Heading>
        <p className="core-line">{oneLiner}</p>
        {rows.length ? (
          <>
            <div className={`lang-bar${selfReported ? ' hatched' : ''}`} aria-hidden="true">
              {rows.map((row, i) => (
                <span key={row.name} className="seg" style={{ flexGrow: selfReported ? 1 : Math.max(row.pct, 0.6), '--si': i } as CSSProperties} />
              ))}
            </div>
            <ul className="legend" aria-label={selfReported ? 'Stack, self-reported' : 'Languages by share of code'}>
              {rows.map((row, i) => (
                <li key={row.name} data-strata-repo={strata.repo ?? undefined} data-lang={row.name} data-pct={selfReported ? undefined : row.pct.toFixed(1)}>
                  <span className="swatch" style={{ '--si': i } as CSSProperties} aria-hidden="true" />
                  {row.name}{selfReported ? null : <span className="mono"> {row.pct.toFixed(1)}%</span>}
                </li>
              ))}
            </ul>
          </>
        ) : null}
        <p className="provenance mono">
          {strata.kind === 'verified' && strata.source
            ? <>GitHub languages, as of {strata.asOf} · <a href={`https://github.com/${strata.repo}`}>source</a></>
            : selfReported ? 'Self-reported stack' : null}
        </p>
        <div className="core-links">
          {href ? <a className="btn" href={href}>Read the case study</a> : null}
          {links.repo ? <a href={links.repo}>Code</a> : null}
          {links.live ? <a href={links.live}>{/npmjs\.com/.test(links.live) ? 'npm' : 'Live'}</a> : null}
        </div>
      </article>
    );
  }
  const cylinder = (
    <span ref={bodyRef} className={`core-body${selfReported ? ' hatched' : ''}`} aria-hidden="true">
      {rows.map((row, i) => (
        <span key={row.name} className="stratum" style={{ flexGrow: selfReported ? 1 : Math.max(row.pct, 0.6), '--si': i } as CSSProperties} />
      ))}
    </span>
  );

  return (
    <article className={`core-sample${flagship ? ' flagship' : ''}${extracted ? ' extracted' : ''}`} data-reveal="" data-live="" id={`project-${slug}`}>
      {flagship ? (
        <button
          type="button"
          className="core-cyl"
          aria-label={extracted ? `${title}: core extracted` : `Press and hold to extract the ${title} core sample`}
          onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); start(); }}
          onPointerUp={stop}
          onPointerCancel={stop}
          onLostPointerCapture={stop}
          onKeyDown={e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); start(); } }}
          onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') stop(); }}
          onContextMenu={e => e.preventDefault()}
        >
          {cylinder}
        </button>
      ) : <div className="core-cyl static">{cylinder}</div>}

      <div className="core-meta">
        <Heading className="core-title">{title}</Heading>
        <p className="core-line">{oneLiner}</p>
        {rows.length ? (
          <ul className="legend" aria-label={selfReported ? 'Stack, self-reported' : 'Languages by share of code'}>
            {rows.map((row, i) => (
              <li key={row.name} data-strata-repo={strata.repo ?? undefined} data-lang={row.name} data-pct={selfReported ? undefined : row.pct.toFixed(1)}>
                <span className="swatch" style={{ '--si': i } as CSSProperties} aria-hidden="true" />
                {row.name}{selfReported ? null : <span className="mono"> {row.pct.toFixed(1)}%</span>}
              </li>
            ))}
          </ul>
        ) : null}
        <p className="provenance mono">
          {strata.kind === 'verified' && strata.source
            ? <>GitHub languages, as of {strata.asOf} · <a href={`https://github.com/${strata.repo}`}>source</a></>
            : selfReported ? 'Self-reported stack' : null}
        </p>
        <div className="core-links" data-revealed={flagship ? String(extracted) : 'true'}>
          {href ? <a className="btn" href={href}>Read the case study</a> : null}
          {links.repo ? <a href={links.repo}>Code</a> : null}
          {links.live ? <a href={links.live}>{/npmjs\.com/.test(links.live) ? 'npm' : 'Live'}</a> : null}
        </div>
      </div>
    </article>
  );
}
