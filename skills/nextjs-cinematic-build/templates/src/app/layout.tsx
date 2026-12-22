import type { Metadata, Viewport } from 'next';
import type { CSSProperties, ReactNode } from 'react';
import Link from 'next/link';
// next/font self-hosts at build time. Calls must be static: if site.json names other faces,
// change these imports and keep only the weights in use.
import { Bricolage_Grotesque, Hanken_Grotesk, Martian_Mono } from 'next/font/google';
import { getSite, getManifest, siteUrl, themeOf } from '@/lib/content';
import { MotionRuntime } from '@/components/MotionRuntime';
import { DepthReadout } from '@/components/DepthReadout';
import { StrataField } from '@/components/StrataField';
import { TraceMargins } from '@/components/TraceMargins';
import './globals.css';
import '../styles/scrub.css';
import '../styles/proof.css';
import '../styles/motion.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], weight: ['600', '800'], variable: '--font-display', display: 'swap', preload: false });
const body = Hanken_Grotesk({ subsets: ['latin'], weight: ['400', '600'], variable: '--font-body', display: 'swap', preload: false });
const mono = Martian_Mono({ subsets: ['latin'], weight: ['400'], variable: '--font-mono', display: 'swap', preload: false });

const site = getSite();
const theme = themeOf(site);

export function generateMetadata(): Metadata {
  const m = getManifest();
  const og = m.hero?.ending ?? m.hero?.poster;
  const ogImage = og ? `${og.base}-${og.widths[0]}.jpg` : undefined;
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: site.meta.title, template: `%s · ${site.person.name}` },
    description: site.meta.description,
    alternates: { canonical: '/' },
    openGraph: { type: 'website', title: site.meta.title, description: site.meta.description, url: '/', images: ogImage ? [{ url: ogImage }] : undefined },
    twitter: { card: ogImage ? 'summary_large_image' : 'summary', title: site.meta.title, description: site.meta.description },
  };
}

export const viewport: Viewport = { themeColor: site.tokens.canvas, colorScheme: 'dark' };

export default function RootLayout({ children }: { children: ReactNode }) {
  const t = site.tokens;
  const tokens = {
    '--canvas': t.canvas, '--panel': t.panel, '--text': t.text, '--text-2': t.textSecondary,
    '--line': t.line, '--accent': t.accent, '--accent-2': t.accentAlt, '--scrim-rgb': t.scrim,
  } as CSSProperties;
  return (
    <html lang={site.meta.locale} className={`${display.variable} ${body.variable} ${mono.variable}`} data-motion={site.motion?.tier ?? 'calm'} data-theme-id={theme.id} style={tokens} suppressHydrationWarning>
      <head>
        {/* Enables JS-only start states; without JS every element shows its final state. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        {theme.backdrop === 'contours' ? <div className="env" aria-hidden="true" data-live=""><StrataField className="env-lines" seed={11} lines={28} /></div> : null}
        {theme.traces && site.motion && site.motion.tier !== 'calm' ? <TraceMargins /> : null}
        <header className="nav">
          <Link className="nav-name" href="/">{site.person.name}</Link>
          {theme.readout ? <DepthReadout readout={theme.readout} /> : null}
          <nav aria-label="Primary">
            {site.proof ? <Link href="/#proof">{site.proof.kicker}</Link> : null}
            <Link href="/#work">Work</Link>
            <Link href="/#experience">Experience</Link>
            <Link href="/#contact">Contact</Link>
          </nav>
        </header>
        <main id="main" tabIndex={-1}>{children}</main>
        <footer className="footer">
          <p>{site.footer.line}</p>
          <ul>{site.footer.links.map(l => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul>
        </footer>
        <MotionRuntime />
      </body>
    </html>
  );
}
