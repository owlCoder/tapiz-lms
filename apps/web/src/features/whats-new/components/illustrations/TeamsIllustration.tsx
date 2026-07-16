export function TeamsIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="168" y="72" width="304" height="216" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeOpacity="0.5" />
      <rect x="192" y="96" width="24" height="24" rx="8" fill="var(--color-primary-300)" fillOpacity="0.2" stroke="var(--color-primary-300)" />
      <rect x="228" y="102" width="120" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="192" y="140" width="24" height="24" rx="8" fill="var(--tapiz-bg-surface)" stroke="var(--color-signal-400)" />
      <rect x="228" y="146" width="150" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="192" y="184" width="24" height="24" rx="8" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" />
      <rect x="228" y="190" width="100" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="192" y="228" width="24" height="24" rx="8" fill="var(--tapiz-bg-surface)" stroke="var(--color-signal-400)" />
      <rect x="228" y="234" width="130" height="10" rx="5" fill="var(--color-border-hi)" />

      <circle cx="440" cy="108" r="26" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" />
      <circle cx="480" cy="128" r="26" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-signal-400)" />
      <circle cx="460" cy="160" r="26" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" />
      <path d="M470 88 l40 16 -12 42 -42 -6 z" fill="none" stroke="var(--color-signal-400)" strokeWidth="3" strokeDasharray="4 5" opacity="0.7" />
    </svg>
  );
}
