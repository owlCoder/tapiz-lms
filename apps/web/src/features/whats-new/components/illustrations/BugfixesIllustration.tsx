export function BugfixesIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <circle cx="320" cy="160" r="70" fill="var(--tapiz-bg-surface-raised)" />
      <circle cx="320" cy="160" r="70" stroke="var(--color-good)" strokeOpacity="0.5" />
      <path d="M290 160 l20 20 40 -44" stroke="var(--color-good)" strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      <rect x="150" y="252" width="120" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="370" y="252" width="120" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="190" y="272" width="260" height="8" rx="4" fill="var(--color-txt-4)" />

      <circle cx="120" cy="90" r="5" fill="var(--color-signal-400)" />
      <circle cx="530" cy="110" r="5" fill="var(--color-primary-300)" />
      <circle cx="500" cy="230" r="4" fill="var(--color-primary-300)" />
    </svg>
  );
}
