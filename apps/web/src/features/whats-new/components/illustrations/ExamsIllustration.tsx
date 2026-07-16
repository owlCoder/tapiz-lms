export function ExamsIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="180" y="64" width="280" height="232" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeOpacity="0.5" />
      <rect x="180" y="64" width="280" height="44" rx="12" fill="var(--tapiz-bg-surface)" />
      <rect x="204" y="80" width="90" height="12" rx="6" fill="var(--color-primary-300)" />
      <circle cx="420" cy="86" r="10" fill="var(--tapiz-bg-surface-muted)" />
      <path d="M415 86 l4 4 8 -9" stroke="var(--color-signal-400)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      <rect x="204" y="132" width="14" height="14" rx="4" fill="var(--color-border-hi)" />
      <rect x="228" y="134" width="200" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="204" y="168" width="14" height="14" rx="4" fill="var(--color-primary-300)" />
      <path d="M206 175 l3 3 6 -7" stroke="var(--tapiz-bg-surface)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="228" y="170" width="200" height="10" rx="5" fill="var(--color-primary-300)" fillOpacity="0.3" />

      <rect x="204" y="204" width="14" height="14" rx="4" fill="var(--color-border-hi)" />
      <rect x="228" y="206" width="150" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="204" y="248" width="256" height="36" rx="8" fill="var(--color-signal-400)" fillOpacity="0.12" />
      <rect x="220" y="260" width="120" height="10" rx="5" fill="var(--color-signal-400)" />

      <circle cx="140" cy="110" r="20" fill="var(--tapiz-bg-surface-raised)" />
      <path d="M132 110 l6 6 12 -14" stroke="var(--color-primary-300)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
