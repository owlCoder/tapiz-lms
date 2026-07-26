export function ScoresheetReleaseIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Column headers */}
      <rect x="56" y="60" width="96" height="9" rx="4.5" fill="var(--color-border-hi)" />
      <rect x="216" y="60" width="64" height="9" rx="4.5" fill="var(--color-border-hi)" />
      <rect x="328" y="60" width="64" height="9" rx="4.5" fill="var(--color-border-hi)" />

      {/* Hidden column: dimmed, dashed, with an eye-off marker */}
      <rect x="424" y="44" width="160" height="264" rx="10" fill="var(--color-border)" fillOpacity="0.28" stroke="var(--color-border-hi)" strokeDasharray="5 4" />
      <rect x="448" y="60" width="64" height="9" rx="4.5" fill="var(--color-border-hi)" />

      {/* Grid rows */}
      <rect x="56" y="90" width="528" height="1" fill="var(--color-border)" />

      <rect x="56" y="108" width="120" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="216" y="108" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="328" y="108" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="448" y="108" width="36" height="8" rx="4" fill="var(--color-border-hi)" fillOpacity="0.6" />
      <rect x="56" y="136" width="528" height="1" fill="var(--color-border)" />

      <rect x="56" y="154" width="98" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="216" y="154" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="328" y="154" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="448" y="154" width="36" height="8" rx="4" fill="var(--color-border-hi)" fillOpacity="0.6" />
      <rect x="56" y="182" width="528" height="1" fill="var(--color-border)" />

      <rect x="56" y="200" width="132" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="216" y="200" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="328" y="200" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="448" y="200" width="36" height="8" rx="4" fill="var(--color-border-hi)" fillOpacity="0.6" />
      <rect x="56" y="228" width="528" height="1" fill="var(--color-border)" />

      <rect x="56" y="246" width="106" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="216" y="246" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="328" y="246" width="36" height="8" rx="4" fill="var(--color-primary-300)" />
      <rect x="448" y="246" width="36" height="8" rx="4" fill="var(--color-border-hi)" fillOpacity="0.6" />

      {/* Eye-off badge on the hidden column */}
      <circle cx="504" cy="292" r="22" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border-hi)" strokeWidth="2" />
      <path
        d="M492 292 c4 -6 8 -9 12 -9 c4 0 8 3 12 9 c-4 6 -8 9 -12 9 c-4 0 -8 -3 -12 -9 z"
        stroke="var(--color-txt-4)"
        strokeWidth="2"
        fill="none"
      />
      <path d="M494 282 l20 20" stroke="var(--color-txt-4)" strokeWidth="2.5" strokeLinecap="round" />

      {/* Scheduled release chip */}
      <rect x="56" y="278" width="188" height="40" rx="10" fill="var(--color-signal-400)" fillOpacity="0.14" stroke="var(--color-signal-400)" />
      <circle cx="82" cy="298" r="11" fill="none" stroke="var(--color-signal-400)" strokeWidth="2.5" />
      <path d="M82 292 v6 l4 3" stroke="var(--color-signal-400)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="104" y="294" width="112" height="8" rx="4" fill="var(--color-signal-400)" />
    </svg>
  );
}
