'use client';
// The stack as an architecture map: the role at the centre, one node per skill group around it, connections drawn
// like the hero's traces. Hover, focus or tap a node to read its technologies in the panel. A technology carries a
// project tag only when that project's repo shows it (content/site.json `items[].in`, tagged from the code).
// Accessibility: real buttons (aria-pressed), a polite live panel, a full no-JS list in <noscript>. Reduced motion:
// no pulses and no transitions. Narrow screens: the nodes become a grid and the drawing is dropped.
import { useState, type CSSProperties } from 'react';
import type { SkillsSection, SkillItem } from '@/lib/content';

type Proj = { slug: string; title: string };
const nameOf = (it: SkillItem) => (typeof it === 'string' ? it : it.name);
const inOf = (it: SkillItem) => (typeof it === 'string' ? [] : it.in ?? []);
const r2 = (v: number) => Number(v.toFixed(2));

function Items({ items, projects }: { items: SkillItem[]; projects: Proj[] }) {
  return (
    <ul className="map-items">
      {items.map(it => {
        const tags = inOf(it).map(slug => projects.find(p => p.slug === slug)).filter((p): p is Proj => !!p);
        return (
          <li key={nameOf(it)}>
            <span className="item-name">{nameOf(it)}</span>
            {tags.map(t => <a key={t.slug} className="item-tag mono" href={`/work/${t.slug}/`}>{t.title}</a>)}
          </li>
        );
      })}
    </ul>
  );
}

export function StackMap({ skills, projects }: { skills: SkillsSection; projects: Proj[] }) {
  const [active, setActive] = useState(0);
  const groups = skills.groups;
  const n = groups.length;
  const pos = groups.map((_, i) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / n;
    return { x: r2(50 + 38 * Math.cos(a)), y: r2(50 + 37 * Math.sin(a)) };
  });
  const current = groups[active] ?? groups[0];

  return (
    <div className="stack-map" data-reveal="" data-live="">
      <div className="map-canvas">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
          {pos.map((p, i) => {
            const q = pos[(i + 1) % n];
            return <line key={`r${i}`} className="ring" x1={p.x} y1={p.y} x2={q.x} y2={q.y} />;
          })}
          {pos.map((p, i) => (
            <g key={`s${i}`} className={`spoke${i === active ? ' on' : ''}`}>
              <line className="base" x1={50} y1={50} x2={p.x} y2={p.y} />
              <line className="pulse" x1={50} y1={50} x2={p.x} y2={p.y} />
            </g>
          ))}
        </svg>
        <div className="hub" aria-hidden="true"><span>{skills.hub}</span></div>
        <ul className="nodes">
          {groups.map((g, i) => (
            <li key={g.name} className="node-slot" style={{ '--x': `${pos[i].x}%`, '--y': `${pos[i].y}%` } as CSSProperties}>
              <button
                type="button"
                className={`node${i === active ? ' on' : ''}`}
                aria-pressed={i === active}
                aria-controls="stack-panel"
                onClick={() => setActive(i)}
                onFocus={() => setActive(i)}
                onMouseEnter={e => { if (window.matchMedia('(hover: hover)').matches) setActive(i); else e.preventDefault(); }}
              >
                {g.name}
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="map-panel" id="stack-panel" aria-live="polite">
        <h3>{current.name}</h3>
        <Items items={current.items} projects={projects} />
      </div>

      <noscript>
        <div className="map-fallback">
          {groups.map(g => (
            <div key={g.name}>
              <h3>{g.name}</h3>
              <Items items={g.items} projects={projects} />
            </div>
          ))}
        </div>
      </noscript>
    </div>
  );
}
