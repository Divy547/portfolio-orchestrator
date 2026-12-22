// Case study: the five layers. Every claim renders with its source label; numbers only from content
// that passed verify-data. Static params come from flagships with a caseStudy.
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSite, getProjects, getSnapshot, getManifest, strataFor, themeOf, imageById, videoById, type Source } from '@/lib/content';
import { CoreSample } from '@/components/CoreSample';
import { ArchitectureDiagram } from '@/components/ArchitectureDiagram';
import { CodeExcerpt } from '@/components/CodeExcerpt';
import { Picture } from '@/components/Picture';

export const dynamicParams = false;
export function generateStaticParams() {
  return getProjects().filter(p => p.flagship && p.caseStudy).map(p => ({ slug: p.slug }));
}

type Params = { params: Promise<{ slug: string }> };
const find = async ({ params }: Params) => {
  const { slug } = await params;
  return getProjects().find(p => p.slug === slug && p.caseStudy);
};

export async function generateMetadata(props: Params): Promise<Metadata> {
  const p = await find(props);
  if (!p) return {};
  return { title: p.title, description: p.oneLiner, alternates: { canonical: `/work/${p.slug}/` } };
}

const SOURCE_LABEL: Record<Source, string> = { repo: 'from the repo', 'you-said': 'in my words', measured: 'measured', resume: 'from my résumé' };
const Src = ({ s }: { s: Source }) => <span className="src mono">{SOURCE_LABEL[s]}</span>;

export default async function CaseStudy(props: Params) {
  const p = await find(props);
  if (!p || !p.caseStudy) notFound();
  const cs = p.caseStudy;
  const m = getManifest();
  const snap = getSnapshot();
  const { strata } = themeOf(getSite()); // the numbered layer labels belong to the descent only

  return (
    <article className="case">
      <header className="case-head section" data-depth="surface">
        <Link className="mono back" href="/#work">← all work</Link>
        <CoreSample variant={getSite().cards?.style} slug={p.slug} title={p.title} oneLiner={p.oneLiner} flagship={false} strata={strataFor(p, snap)} href={null} links={p.links} headingLevel="h2" />
      </header>

      <section className="section layer" data-depth="interface" aria-labelledby="l-interface">
        {strata ? <p className="kicker mono">01 interface</p> : null}
        <h2 id="l-interface" className="display">What it does</h2>
        <p>{cs.interface.summary}</p>
        <p className="muted">{cs.interface.audience}</p>
        <div className="media-row">
          {p.media.map(md => {
            if (md.kind === 'image') {
              const img = imageById(m, md.id);
              return img ? <Picture key={md.id} set={img} alt={md.alt} sizes="(min-width: 1000px) 900px, 100vw" /> : null;
            }
            const v = videoById(m, md.id);
            return v ? <video key={md.id} src={v.src} poster={v.poster ?? undefined} controls preload="none" playsInline aria-label={md.alt} /> : null;
          })}
        </div>
      </section>

      <section className="section layer" data-depth="logic" aria-labelledby="l-logic">
        {strata ? <p className="kicker mono">02 logic</p> : null}
        <h2 id="l-logic" className="display">How it is built, and why</h2>
        <ArchitectureDiagram title={p.title} nodes={cs.logic.architecture.nodes} edges={cs.logic.architecture.edges} />
        <ol className="decisions">
          {cs.logic.decisions.map((d, i) => (
            <li key={i} data-reveal="">
              <h3>{d.decision} <Src s={d.source} /></h3>
              <p><strong>Instead of:</strong> {d.alternatives.join(', ')}</p>
              <p><strong>Why:</strong> {d.why}</p>
              <p><strong>Cost:</strong> {d.cost}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="section layer" data-depth="memory" aria-labelledby="l-memory">
        {strata ? <p className="kicker mono">03 memory</p> : null}
        <h2 id="l-memory" className="display">Data and state <Src s={cs.memory.source} /></h2>
        <p>{cs.memory.dataModel}</p>
        <p>{cs.memory.stateFlow}</p>
      </section>

      <section className="section layer" data-depth="metal" aria-labelledby="l-metal">
        {strata ? <p className="kicker mono">04 metal</p> : null}
        <h2 id="l-metal" className="display">Where it runs, and what broke <Src s={cs.metal.source} /></h2>
        <p>{cs.metal.infra}</p>
        <p>{cs.metal.performance}</p>
        {cs.metal.hardestBug ? (
          <div className="bug" data-reveal="">
            <h3>The hardest bug <Src s={cs.metal.hardestBug.source} /></h3>
            <p><strong>Symptom:</strong> {cs.metal.hardestBug.symptom}</p>
            <p><strong>Root cause:</strong> {cs.metal.hardestBug.rootCause}</p>
            <p><strong>Fix:</strong> {cs.metal.hardestBug.fix}</p>
          </div>
        ) : null}
        {p.repo ? cs.code.map(c => <CodeExcerpt key={`${c.path}-${c.startLine}`} repo={p.repo!} {...c} />) : null}
      </section>

      <section className="section layer" data-depth="core" aria-labelledby="l-core">
        {strata ? <p className="kicker mono">05 core</p> : null}
        <h2 id="l-core" className="display">What changed</h2>
        {cs.core.outcomes.length ? (
          <dl className="outcomes">
            {cs.core.outcomes.map((o, i) => (
              <div key={i} data-reveal="">
                <dt>{o.claim}</dt>
                <dd><span className="display">{o.value}</span> <Src s={o.source} />{o.evidence ? <span className="evidence muted"> {o.evidence}</span> : null}</dd>
              </div>
            ))}
          </dl>
        ) : null}
        <p>{cs.core.retrospective}</p>
        <Link className="btn cta" href="/#contact">Talk about this project</Link>
      </section>
    </article>
  );
}
