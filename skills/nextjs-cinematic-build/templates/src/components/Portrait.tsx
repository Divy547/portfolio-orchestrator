// The user's REAL photograph. The image files are untouched (crop + resize only, SSIM-verified).
// The duotone is a CSS/SVG filter on a stacked copy of the same files (one download); hover or focus
// fades the copy away to show the untouched photo. The reveal is a one-time upward extraction.
import type { CSSProperties } from 'react';
import type { Manifest } from '@/lib/content';
import { Picture } from './Picture';

const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);

export function Portrait({ portrait, alt, name, shadow, highlight }: {
  portrait: Manifest['portrait']; alt: string; name: string; shadow: string; highlight: string;
}) {
  if (portrait.status !== 'ready') {
    const initials = name.split(/\s+/).map(p => p[0]).join('').slice(0, 2).toUpperCase();
    return (
      <figure className="portrait pending" data-reveal="">
        <div className="portrait-frame monogram" role="img" aria-label={`${name} (photo coming soon)`}>
          <span className="display">{initials}</span>
        </div>
      </figure>
    );
  }
  const [r0, g0, b0] = hex(shadow);
  const [r1, g1, b1] = hex(highlight);
  return (
    <figure className="portrait" data-reveal="" tabIndex={0}>
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: 'absolute' }}>
        <filter id="portrait-duotone" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values="0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0" />
          <feComponentTransfer>
            <feFuncR type="table" tableValues={`${r0.toFixed(3)} ${r1.toFixed(3)}`} />
            <feFuncG type="table" tableValues={`${g0.toFixed(3)} ${g1.toFixed(3)}`} />
            <feFuncB type="table" tableValues={`${b0.toFixed(3)} ${b1.toFixed(3)}`} />
          </feComponentTransfer>
        </filter>
      </svg>
      <div className="portrait-frame" style={{ aspectRatio: `${portrait.width} / ${portrait.height}` } as CSSProperties}>
        <div className="portrait-inner">
          <Picture set={portrait} alt={alt} sizes="(min-width: 900px) 420px, 80vw" imgClassName="cover" />
          <Picture set={portrait} alt="" sizes="(min-width: 900px) 420px, 80vw" className="duotone" imgClassName="cover" />
        </div>
      </div>
    </figure>
  );
}
