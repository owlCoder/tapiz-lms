/** Release 2.161026: calmer, framed look with a large greeting and soft cards. */
export function FreshLookIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="20" y="20" width="600" height="320" rx="22" fill="var(--tapiz-bg-surface)" />

      {/* Hero panel with greeting */}
      <rect x="44" y="44" width="552" height="142" rx="18" fill="var(--tapiz-bg-surface-muted)" stroke="var(--color-border)" />
      <rect x="72" y="70" width="14" height="2" rx="1" fill="var(--color-border-hi)" />
      <rect x="94" y="66" width="96" height="9" rx="4.5" fill="var(--color-border-hi)" />
      <rect x="72" y="92" width="120" height="26" rx="10" fill="var(--color-border-hi)" />
      <rect x="200" y="92" width="150" height="26" rx="10" fill="var(--color-primary-300)" />
      <rect x="72" y="138" width="230" height="1.5" fill="var(--color-border)" />
      <rect x="72" y="152" width="58" height="18" rx="9" fill="var(--tapiz-bg-surface)" stroke="var(--color-border)" />

      {/* Shortcut tiles on the right */}
      <rect x="390" y="70" width="90" height="46" rx="12" fill="var(--tapiz-bg-surface)" stroke="var(--color-border)" />
      <rect x="402" y="82" width="22" height="22" rx="6" fill="var(--color-primary-300)" />
      <rect x="430" y="88" width="38" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="492" y="70" width="90" height="46" rx="12" fill="var(--tapiz-bg-surface)" stroke="var(--color-border)" />
      <rect x="504" y="82" width="22" height="22" rx="6" fill="var(--color-border-hi)" />
      <rect x="532" y="88" width="38" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="390" y="124" width="90" height="46" rx="12" fill="var(--tapiz-bg-surface)" stroke="var(--color-border)" />
      <rect x="402" y="136" width="22" height="22" rx="6" fill="var(--color-border-hi)" />
      <rect x="492" y="124" width="90" height="46" rx="12" fill="var(--tapiz-bg-surface)" stroke="var(--color-border)" />
      <rect x="504" y="136" width="22" height="22" rx="6" fill="var(--color-border-hi)" />

      {/* Section title with hairline */}
      <rect x="44" y="212" width="110" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="166" y="216.5" width="430" height="1.5" fill="var(--color-border)" />

      {/* Soft KPI cards */}
      {[44, 186, 328, 470].map((x, i) => (
        <g key={x}>
          <rect x={x} y="238" width="126" height="78" rx="16" fill="var(--tapiz-bg-surface-muted)" />
          <rect x={x + 16} y="254" width="34" height="18" rx="6" fill={i === 0 ? "var(--color-primary-300)" : "var(--color-border-hi)"} />
          <rect x={x + 16} y="282" width="70" height="6" rx="3" fill="var(--color-border-hi)" />
          <rect x={x + 16} y="298" width="94" height="4" rx="2" fill="var(--color-border)" />
        </g>
      ))}
    </svg>
  );
}
