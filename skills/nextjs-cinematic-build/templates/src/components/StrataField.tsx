// Code-drawn topographic strata (deterministic SVG). Used as the css-mode hero and the fixed
// background environment. No data meaning: purely decorative, always aria-hidden.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export function StrataField({ className, seed = 3, lines = 22 }: { className?: string; seed?: number; lines?: number }) {
  const r = rng(seed);
  const W = 1600, H = 1000;
  const paths: string[] = [];
  for (let i = 0; i < lines; i++) {
    const y0 = (H / (lines + 1)) * (i + 1);
    const a1 = 6 + r() * 18, f1 = 1 + r() * 2.5, p1 = r() * Math.PI * 2;
    const a2 = 2 + r() * 8, f2 = 3 + r() * 4, p2 = r() * Math.PI * 2;
    let d = '';
    for (let x = 0; x <= W; x += 40) {
      const t = x / W;
      const y = y0 + a1 * Math.sin(t * Math.PI * f1 + p1) + a2 * Math.sin(t * Math.PI * f2 + p2);
      d += `${x === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)} `;
    }
    paths.push(d.trim());
  }
  return (
    <svg className={className} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      {paths.map((d, i) => (
        <path key={i} d={d} fill="none" stroke="currentColor" strokeWidth={i % 5 === 0 ? 1.4 : 0.7} opacity={i % 5 === 0 ? 0.55 : 0.3} vectorEffect="non-scaling-stroke" />
      ))}
    </svg>
  );
}
