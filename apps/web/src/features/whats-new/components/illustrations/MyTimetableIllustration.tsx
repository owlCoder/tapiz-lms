export function MyTimetableIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Person chip: this is *my* week */}
      <circle cx="80" cy="76" r="22" fill="var(--color-primary-300)" fillOpacity="0.18" stroke="var(--color-primary-300)" />
      <circle cx="80" cy="70" r="7" fill="var(--color-primary-300)" />
      <path d="M69 88 a11 9 0 0 1 22 0" fill="var(--color-primary-300)" />
      <rect x="116" y="66" width="128" height="10" rx="5" fill="var(--color-primary-300)" />
      <rect x="116" y="84" width="88" height="8" rx="4" fill="var(--color-border-hi)" />

      {/* Today card, highlighted */}
      <rect x="56" y="124" width="252" height="184" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="76" y="146" width="64" height="8" rx="4" fill="var(--color-primary-300)" />

      <rect x="76" y="170" width="212" height="40" rx="8" fill="var(--color-primary-300)" fillOpacity="0.14" />
      <rect x="88" y="182" width="8" height="16" rx="4" fill="var(--color-primary-300)" />
      <rect x="108" y="181" width="96" height="7" rx="3.5" fill="var(--color-primary-300)" />
      <rect x="108" y="194" width="64" height="6" rx="3" fill="var(--color-border-hi)" />

      <rect x="76" y="220" width="212" height="40" rx="8" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="88" y="232" width="8" height="16" rx="4" fill="var(--color-border-hi)" />
      <rect x="108" y="231" width="82" height="7" rx="3.5" fill="var(--color-border-hi)" />
      <rect x="108" y="244" width="56" height="6" rx="3" fill="var(--color-border-hi)" />

      <rect x="76" y="270" width="212" height="24" rx="8" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="88" y="279" width="70" height="6" rx="3" fill="var(--color-border-hi)" />

      {/* Week strip beside it */}
      <rect x="332" y="124" width="252" height="184" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="352" y="146" width="52" height="8" rx="4" fill="var(--color-border-hi)" />

      <rect x="352" y="170" width="48" height="60" rx="8" fill="var(--color-primary-300)" fillOpacity="0.16" stroke="var(--color-primary-300)" />
      <rect x="408" y="170" width="48" height="34" rx="8" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="464" y="170" width="48" height="60" rx="8" fill="var(--color-primary-300)" fillOpacity="0.16" stroke="var(--color-primary-300)" />
      <rect x="520" y="170" width="48" height="34" rx="8" fill="var(--tapiz-bg-surface-muted)" />

      <rect x="352" y="242" width="48" height="34" rx="8" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="408" y="242" width="48" height="52" rx="8" fill="var(--color-primary-300)" fillOpacity="0.16" stroke="var(--color-primary-300)" />
      <rect x="464" y="242" width="48" height="34" rx="8" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="520" y="242" width="48" height="34" rx="8" fill="var(--tapiz-bg-surface-muted)" />

      {/* Export affordance */}
      <circle cx="556" cy="76" r="22" fill="var(--color-signal-400)" fillOpacity="0.16" stroke="var(--color-signal-400)" />
      <path d="M556 66 v18 M548 78 l8 8 8 -8" stroke="var(--color-signal-400)" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
