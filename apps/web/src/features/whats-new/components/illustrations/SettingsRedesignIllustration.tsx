/** Release 2.161026: settings with a profile card, grouped navigation and card sections. */
export function SettingsRedesignIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Profile card */}
      <rect x="44" y="44" width="170" height="56" rx="14" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <circle cx="70" cy="72" r="15" fill="var(--color-border-hi)" />
      <rect x="94" y="62" width="80" height="7" rx="3.5" fill="var(--color-border-hi)" />
      <rect x="94" y="76" width="44" height="10" rx="5" fill="var(--color-border)" />

      {/* Search */}
      <rect x="44" y="112" width="170" height="26" rx="9" fill="var(--tapiz-bg-surface)" stroke="var(--color-border)" />
      <circle cx="60" cy="125" r="5" stroke="var(--color-border-hi)" strokeWidth="2" />

      {/* Grouped navigation */}
      {[0, 1, 2].map((g) => (
        <g key={g}>
          <rect x="48" y={154 + g * 58} width="40" height="5" rx="2.5" fill="var(--color-border-hi)" />
          <rect x="44" y={166 + g * 58} width="170" height="30" rx="9" fill={g === 1 ? "var(--tapiz-bg-surface-raised)" : "transparent"} stroke={g === 1 ? "var(--color-border)" : "transparent"} />
          <rect x="52" y={172 + g * 58} width="18" height="18" rx="5" fill={g === 1 ? "var(--color-primary-300)" : "var(--color-border)"} />
          <rect x="78" y={178 + g * 58} width="70" height="6" rx="3" fill="var(--color-border-hi)" />
        </g>
      ))}

      {/* Section heading */}
      <rect x="240" y="48" width="34" height="34" rx="11" fill="var(--color-primary-300)" fillOpacity="0.18" />
      <rect x="250" y="58" width="14" height="14" rx="4" fill="var(--color-primary-300)" />
      <rect x="286" y="52" width="120" height="11" rx="5.5" fill="var(--color-border-hi)" />
      <rect x="286" y="70" width="220" height="6" rx="3" fill="var(--color-border)" />

      {/* Card sections */}
      <rect x="240" y="100" width="356" height="104" rx="16" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="260" y="118" width="96" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="260" y="134" width="190" height="5" rx="2.5" fill="var(--color-border)" />
      <rect x="260" y="156" width="316" height="32" rx="10" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="276" y="168" width="110" height="7" rx="3.5" fill="var(--color-border-hi)" />
      <rect x="528" y="164" width="34" height="16" rx="8" fill="var(--color-primary-300)" />
      <circle cx="554" cy="172" r="6" fill="var(--tapiz-bg-surface)" />

      <rect x="240" y="216" width="356" height="100" rx="16" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="260" y="234" width="80" height="8" rx="4" fill="var(--color-border-hi)" />
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <circle key={i} cx={274 + i * 38} cy="282" r="13" fill={i === 1 ? "var(--color-primary-300)" : "var(--color-border-hi)"} stroke={i === 1 ? "var(--color-signal-400)" : "transparent"} strokeWidth="3" />
      ))}
    </svg>
  );
}
