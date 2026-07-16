export function MailIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="160" y="80" width="180" height="130" rx="10" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeOpacity="0.5" />
      <path d="M160 90 l90 65 90 -65" stroke="var(--color-primary-300)" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="180" y="228" width="140" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="300" y="150" width="180" height="130" rx="10" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-signal-400)" strokeOpacity="0.6" />
      <path d="M300 160 l90 65 90 -65" stroke="var(--color-signal-400)" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="320" y="298" width="140" height="10" rx="5" fill="var(--color-border-hi)" />

      <circle cx="450" cy="110" r="16" fill="var(--tapiz-bg-surface)" />
      <path d="M443 110 l5 5 9 -10" stroke="var(--color-good)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
