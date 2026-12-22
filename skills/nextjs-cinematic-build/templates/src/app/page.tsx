// Home: hero descent → proof (the role's instant proof, when set) → core (portrait) → work (core samples) → experience → contact.
// Every viewer-facing string comes from content/*.json verbatim. Adjust layout freely; keep the
// data flow (verified strata, sourced experience) and the section ids/data-depth labels.
import { getSite, getProjects, getSnapshot, getManifest, strataFor, siteUrl, sceneColors } from '@/lib/content';
import { ScrubHero } from '@/components/ScrubHero';
import { ProceduralHero } from '@/components/ProceduralHero';
import { Portrait } from '@/components/Portrait';
import { CoreSample } from '@/components/CoreSample';
import { EventPipeline } from '@/components/EventPipeline';
import { ContactActions } from '@/components/ContactActions';
import { StackMap } from '@/components/StackMap';

export default function Home() {
  const site = getSite();
  const projects = getProjects();
  const snap = getSnapshot();
  const m = getManifest();
  const { core, work, skills, experience, contact } = site.sections;
  const flagships = projects.filter(p => p.flagship);
  const others = projects.filter(p => !p.flagship);
  const person = {
    '@context': 'https://schema.org', '@type': 'Person', name: site.person.name, jobTitle: site.person.role, url: siteUrl(),
    sameAs: site.footer.links.map(l => l.href).filter(h => h.startsWith('http')),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replace(/</g, '\\u003c') }} />
      {m.heroMode === 'procedural' ? (
        <ProceduralHero
          heightVh={site.hero.heightVh}
          bands={site.hero.bands}
          settle={site.hero.settle}
          staticCopy={site.hero.static}
          poster={m.hero?.poster ?? null}
          ending={m.hero?.ending ?? null}
          scene={site.hero.scene}
          colors={sceneColors(site.tokens)}
        />
      ) : (
        <ScrubHero
          mode={m.heroMode}
          heightVh={site.hero.heightVh}
          bands={site.hero.bands}
          settle={site.hero.settle}
          staticCopy={site.hero.static}
          videos={m.hero?.video ?? []}
          poster={m.hero?.poster ?? null}
          ending={m.hero?.ending ?? null}
        />
      )}

      {site.proof?.kind === 'event-pipeline' ? <EventPipeline spec={site.proof} /> : null}

      <section id="core" className="section core" data-depth="core" aria-labelledby="core-h">
        <Portrait portrait={m.portrait} alt={core.portraitAlt} name={site.person.name} shadow={site.tokens.canvas} highlight={site.tokens.text} />
        <div className="core-copy" data-reveal="">
          {core.kicker ? <p className="kicker mono">{core.kicker}</p> : null}
          <h2 id="core-h" className="display">{core.heading}</h2>
          {core.body?.map((p, i) => <p key={i}>{p}</p>)}
        </div>
      </section>

      <section id="work" className="section work" data-depth="logic" aria-labelledby="work-h">
        <header data-reveal="">
          {work.kicker ? <p className="kicker mono">{work.kicker}</p> : null}
          <h2 id="work-h" className="display">{work.heading}</h2>
          {work.body?.map((p, i) => <p key={i}>{p}</p>)}
        </header>
        <div className="samples flagships">
          {flagships.map(p => (
            <CoreSample key={p.slug} variant={site.cards?.style} slug={p.slug} title={p.title} oneLiner={p.oneLiner} flagship strata={strataFor(p, snap)} href={p.caseStudy ? `/work/${p.slug}/` : null} links={p.links} />
          ))}
        </div>
        {others.length ? (
          <div className="samples others">
            {others.map(p => (
              <CoreSample key={p.slug} variant={site.cards?.style} slug={p.slug} title={p.title} oneLiner={p.oneLiner} flagship={false} strata={strataFor(p, snap)} href={null} links={p.links} />
            ))}
          </div>
        ) : null}
      </section>

      {skills ? (
        <section id="skills" className="section skills" data-depth="memory" aria-labelledby="skills-h">
          <header data-reveal="">
            {skills.kicker ? <p className="kicker mono">{skills.kicker}</p> : null}
            <h2 id="skills-h" className="display">{skills.heading}</h2>
          </header>
          {skills.style === 'map' ? (
            <StackMap skills={skills} projects={flagships.map(p => ({ slug: p.slug, title: p.title }))} />
          ) : (
            <div className="skill-rows">
              {skills.groups.map(g => (
                <div key={g.name} className="skill-group" data-reveal="">
                  <h3>{g.name}</h3>
                  <ul>{g.items.map(it => { const name = typeof it === 'string' ? it : it.name; return <li key={name}>{name}</li>; })}</ul>
                </div>
              ))}
            </div>
          )}
          {skills.note ? <p className="provenance mono">{skills.note}</p> : null}
        </section>
      ) : null}

      <section id="experience" className="section experience" data-depth="bedrock" aria-labelledby="exp-h">
        <header data-reveal="">
          {experience.kicker ? <p className="kicker mono">{experience.kicker}</p> : null}
          <h2 id="exp-h" className="display">{experience.heading}</h2>
        </header>
        <ol className="timeline">
          {experience.items.map(it => (
            <li key={`${it.org}-${it.period}`} data-reveal="">
              <p className="mono period">{it.period}</p>
              <h3>{it.role}, {it.org}</h3>
              <ul>{it.points.map((pt, i) => <li key={i}>{pt}</li>)}</ul>
            </li>
          ))}
        </ol>
      </section>

      <section id="contact" className="section contact" data-depth="surface" aria-labelledby="contact-h">
        <div data-reveal="">
          {contact.kicker ? <p className="kicker mono">{contact.kicker}</p> : null}
          <h2 id="contact-h" className="display">{contact.heading}</h2>
          {contact.body?.map((p, i) => <p key={i}>{p}</p>)}
          <a className="btn cta" href={contact.cta.href} {...(/^https?:/.test(contact.cta.href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{contact.cta.label}</a>
          {contact.address ? <p className="contact-address mono">{contact.address}</p> : null}
          {contact.actions?.length ? <ContactActions actions={contact.actions} /> : null}
        </div>
      </section>
    </>
  );
}
