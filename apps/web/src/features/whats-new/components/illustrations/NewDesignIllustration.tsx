export function NewDesignIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="48" y="56" width="180" height="14" rx="7" fill="var(--color-primary-300)" />
      <rect x="48" y="84" width="320" height="10" rx="5" fill="var(--color-border-hi)" />

      <rect x="48" y="128" width="256" height="88" rx="10" fill="var(--tapiz-bg-surface-raised)" />
      <rect x="48" y="128" width="256" height="88" rx="10" stroke="var(--color-primary-300)" strokeOpacity="0.4" />
      <circle cx="80" cy="164" r="14" fill="var(--color-signal-400)" />
      <rect x="104" y="156" width="140" height="10" rx="5" fill="var(--color-primary-300)" />
      <rect x="104" y="176" width="100" height="8" rx="4" fill="var(--color-txt-4)" />

      <rect x="320" y="128" width="272" height="88" rx="10" fill="var(--tapiz-bg-surface-raised)" />
      <rect x="320" y="128" width="272" height="88" rx="10" stroke="var(--color-primary-300)" strokeOpacity="0.4" />
      <circle cx="352" cy="164" r="14" fill="var(--color-primary-300)" />
      <rect x="376" y="156" width="150" height="10" rx="5" fill="var(--color-primary-300)" />
      <rect x="376" y="176" width="110" height="8" rx="4" fill="var(--color-txt-4)" />

      <rect x="48" y="240" width="544" height="64" rx="10" fill="var(--tapiz-bg-surface-raised)" />
      <circle cx="80" cy="272" r="14" fill="var(--color-good)" />
      <rect x="104" y="264" width="200" height="10" rx="5" fill="var(--color-primary-300)" />
      <rect x="104" y="284" width="140" height="8" rx="4" fill="var(--color-txt-4)" />

      <path d="M540 60 l6 14 14 6 -14 6 -6 14 -6 -14 -14 -6 14 -6 z" fill="var(--color-signal-400)" />
      <path d="M570 96 l4 9 9 4 -9 4 -4 9 -4 -9 -9 -4 9 -4 z" fill="var(--color-signal-400)" opacity="0.7" />
    </svg>
  );
}
