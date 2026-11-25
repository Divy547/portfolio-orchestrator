// Temporary route installed by scripts/capture-hero.mjs as src/app/hero-capture/page.tsx (then removed).
import type { Metadata } from 'next';
import { getSite, sceneColors } from '@/lib/content';
import { CaptureClient } from '@/capture/CaptureClient';

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function HeroCapturePage() {
  const site = getSite();
  return <CaptureClient colors={sceneColors(site.tokens)} scene={site.hero.scene} />;
}
