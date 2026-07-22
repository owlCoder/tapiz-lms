export function FlashcardsIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="90" y="72" width="200" height="140" rx="14" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border-hi)" transform="rotate(-6 190 142)" />
      <rect x="120" y="200" width="200" height="140" rx="14" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" transform="rotate(4 220 270)" />
      <rect x="150" y="120" width="200" height="140" rx="14" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="176" y="146" width="120" height="12" rx="6" fill="var(--color-primary-300)" />
      <rect x="176" y="172" width="148" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="176" y="192" width="100" height="10" rx="5" fill="var(--color-border-hi)" />
      <path d="M186 236 l10 10 20 -22" stroke="var(--color-signal-400)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      <rect x="404" y="88" width="152" height="184" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="424" y="112" width="80" height="10" rx="5" fill="var(--color-primary-300)" />
      <rect x="424" y="136" width="112" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="424" y="154" width="90" height="8" rx="4" fill="var(--color-border-hi)" />
      <circle cx="480" cy="222" r="26" fill="var(--color-primary-300)" fillOpacity="0.14" />
      <path d="M468 222 h24 M480 210 v24" stroke="var(--color-primary-300)" strokeWidth="4" strokeLinecap="round" />

      <circle cx="120" cy="90" r="14" fill="var(--color-signal-400)" fillOpacity="0.18" />
      <path d="M114 90 l4 4 8 -8" stroke="var(--color-signal-400)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
