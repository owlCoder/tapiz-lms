export function IntroIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <circle cx="320" cy="150" r="64" fill="var(--tapiz-bg-surface-raised)" />
      <circle cx="320" cy="150" r="64" stroke="var(--color-primary-300)" strokeOpacity="0.5" />
      <path d="M320 118 l10 22 22 10 -22 10 -10 22 -10 -22 -22 -10 22 -10 z" fill="var(--color-signal-400)" />
      <path d="M368 108 l6 13 13 6 -13 6 -6 13 -6 -13 -13 -6 13 -6 z" fill="var(--color-primary-300)" />
      <path d="M276 190 l5 11 11 5 -11 5 -5 11 -5 -11 -11 -5 11 -5 z" fill="var(--color-primary-300)" opacity="0.8" />

      <rect x="220" y="248" width="200" height="12" rx="6" fill="var(--color-border-hi)" />
      <rect x="252" y="272" width="136" height="8" rx="4" fill="var(--color-border-hi)" />
    </svg>
  );
}
