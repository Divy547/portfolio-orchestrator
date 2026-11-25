// Pieces shared by the video hero and the procedural hero. Server-safe (no hooks).
import type { Band, Cta, ImageSet } from '@/lib/content';
import { SplitLine } from './SplitLine';
import { Picture } from './Picture';
import { StrataField } from './StrataField';

export type HeroCopy = { headline: string; sub: string | null; cta: Cta };

/** The composed static hero: still image (or code-drawn strata) with the captions already in place. */
export function HeroStatic({ copy, image, media, lazy = false }: { copy: HeroCopy; image: ImageSet | null; media?: string; lazy?: boolean }) {
  return (
    <div className="hero-static">
      <div className="hero-static-media" aria-hidden="true">
        {image
          ? <Picture set={image} alt="" priority={!lazy} media={media} imgClassName="cover" />
          : <StrataField className="cover" seed={7} />}
      </div>
      <div className="hero-static-copy">
        <h1 className="display">{copy.headline}</h1>
        {copy.sub ? <p className="lede">{copy.sub}</p> : null}
        <a className="btn" href={copy.cta.href}>{copy.cta.label}</a>
      </div>
    </div>
  );
}

/** The caption bands plus the settle band. Their opacity and --k are driven by createBandDriver. */
export function StageBands({ bands, settle, settleStart }: { bands: Band[]; settle: HeroCopy; settleStart: number }) {
  return (
    <>
      {bands.map((b, i) => (
        <div key={b.id} className={`band align-${b.align}`} data-first={i === 0 ? '' : undefined} data-a={b.range[0]} data-b={b.range[1]} data-ramp={b.ramp ?? undefined} data-depth={b.depthLabel}>
          {b.lines.map((line, j) => <SplitLine key={j} text={line} entrance={b.entrance} as="p" className="band-line display" />)}
          {b.sub ? <p className="band-sub">{b.sub}</p> : null}
        </div>
      ))}
      <div className="band band-settle align-center" data-a={settleStart} data-b={1} data-depth="core">
        <SplitLine text={settle.headline} entrance="rise" as="h1" className="band-line display" />
        {settle.sub ? <p className="settle-sub">{settle.sub}</p> : null}
        <div className="settle-cta"><a className="btn" href={settle.cta.href}>{settle.cta.label}</a></div>
      </div>
    </>
  );
}

export const settleStartOf = (bands: Band[]) => Math.max(bands.length ? bands[bands.length - 1].range[1] : 0.8, 0.82);
