// The portrait, in one of three states (portrait.status in the asset manifest):
//   drawn    the wall draws it disc by disc in the theme's own inks, from a small map of light and dark that
//            scripts/portrait-discs.py made from the photo. The photo is not shipped, and the map holds no more
//            detail than the discs show. The two pictures are the same drawing, for reduced motion, no JavaScript
//            and no WebGL; otherwise they never load.
//   ready    the untouched photo
//   pending  the person's initials on a disc
import type { Manifest } from '@/lib/content';
import { Picture } from './Picture';
import { WallStill } from './wall/WallStill';

export function Portrait({ alt, set, initials }: { alt: string; set: Manifest['portrait']; initials: string }) {
  if (set.status === 'ready') return <figure className="portrait portrait-photo" data-reveal=""><Picture set={set} alt={alt} sizes="(min-width: 820px) 540px, 100vw" /></figure>;
  if (set.status === 'pending') return <div className="portrait" aria-hidden="true" data-reveal="" data-pic="initials" data-arg={initials}><WallStill pic="initials" arg={initials} /></div>;
  return (
    <figure className="portrait" role="img" aria-label={alt} data-reveal="" data-pic="halo" data-map="/media/portrait/tone.webp">
      <WallStill pic="halo" />
      {/* eslint-disable-next-line @next/next/no-img-element -- static export, already sized */}
      {(['dark', 'light'] as const).map(t => <img key={t} className={`portrait-${t}`} src={`/media/portrait/${t}.webp`} alt="" width={1080} height={1440} loading="lazy" decoding="async" />)}
    </figure>
  );
}
