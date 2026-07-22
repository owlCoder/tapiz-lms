export function LandingRedesignIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="56" y="56" width="528" height="240" rx="10" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="56" y="56" width="528" height="36" rx="10" fill="var(--tapiz-bg-surface)" />
      <circle cx="80" cy="74" r="5" fill="var(--color-signal-400)" />
      <circle cx="98" cy="74" r="5" fill="var(--color-primary-300)" />
      <circle cx="116" cy="74" r="5" fill="var(--color-border-hi)" />

      <rect x="88" y="130" width="180" height="16" rx="6" fill="var(--color-primary-300)" />
      <rect x="88" y="158" width="220" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="88" y="176" width="150" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="88" y="206" width="110" height="30" rx="8" fill="var(--color-primary-300)" />

      <rect x="360" y="120" width="188" height="130" rx="14" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" strokeOpacity="0.5" />
      <circle cx="454" cy="185" r="34" fill="var(--color-primary-300)" fillOpacity="0.16" />
      <path d="M454 165 v40 M434 185 h40" stroke="var(--color-primary-300)" strokeWidth="4" strokeLinecap="round" />

      <path d="M420 150 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 z" fill="var(--color-signal-400)" />
    </svg>
  );
}
