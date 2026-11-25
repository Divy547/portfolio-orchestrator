// Decorative circuit traces down both margins (wide screens, motion tiers matched and bold). Pure SVG, no JS:
// the pulses animate in CSS while the layer is on screen (`data-live`). Same vocabulary as the hero's traces.
export function TraceMargins() {
  const d = 'M28 0 V160 H10 V380 H44 V640 H18 V900 H40 V1200 H12 V1500';
  return (
    <div className="trace-margins" aria-hidden="true" data-live="">
      {(['l', 'r'] as const).map(side => (
        <svg key={side} className={side} viewBox="0 0 56 1500" preserveAspectRatio="none" focusable="false">
          <path d={d} />
          <path className="pulse" d={d} />
        </svg>
      ))}
    </div>
  );
}
