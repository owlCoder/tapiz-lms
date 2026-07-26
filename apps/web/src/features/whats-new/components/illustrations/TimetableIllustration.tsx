export function TimetableIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Day columns header */}
      <rect x="112" y="52" width="76" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="204" y="52" width="76" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="296" y="52" width="76" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="388" y="52" width="76" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="480" y="52" width="76" height="10" rx="5" fill="var(--color-border-hi)" />

      {/* Hour gutter */}
      <rect x="52" y="96" width="36" height="8" rx="4" fill="var(--color-border)" />
      <rect x="52" y="152" width="36" height="8" rx="4" fill="var(--color-border)" />
      <rect x="52" y="208" width="36" height="8" rx="4" fill="var(--color-border)" />
      <rect x="52" y="264" width="36" height="8" rx="4" fill="var(--color-border)" />

      {/* Grid lines */}
      <path
        d="M100 84 H568 M100 140 H568 M100 196 H568 M100 252 H568 M100 308 H568"
        stroke="var(--color-border)"
        strokeWidth="1"
      />

      {/* Placed classes */}
      <rect x="108" y="90" width="84" height="44" rx="8" fill="var(--color-primary-300)" fillOpacity="0.18" stroke="var(--color-primary-300)" />
      <rect x="118" y="104" width="52" height="7" rx="3.5" fill="var(--color-primary-300)" />
      <rect x="118" y="117" width="36" height="6" rx="3" fill="var(--color-primary-300)" fillOpacity="0.55" />

      <rect x="200" y="146" width="84" height="44" rx="8" fill="var(--color-primary-300)" fillOpacity="0.18" stroke="var(--color-primary-300)" />
      <rect x="210" y="160" width="46" height="7" rx="3.5" fill="var(--color-primary-300)" />
      <rect x="210" y="173" width="32" height="6" rx="3" fill="var(--color-primary-300)" fillOpacity="0.55" />

      <rect x="292" y="90" width="84" height="100" rx="8" fill="var(--color-signal-400)" fillOpacity="0.16" stroke="var(--color-signal-400)" />
      <rect x="302" y="104" width="56" height="7" rx="3.5" fill="var(--color-signal-400)" />
      <rect x="302" y="117" width="40" height="6" rx="3" fill="var(--color-signal-400)" fillOpacity="0.6" />

      <rect x="384" y="202" width="84" height="44" rx="8" fill="var(--color-primary-300)" fillOpacity="0.18" stroke="var(--color-primary-300)" />
      <rect x="394" y="216" width="50" height="7" rx="3.5" fill="var(--color-primary-300)" />
      <rect x="394" y="229" width="30" height="6" rx="3" fill="var(--color-primary-300)" fillOpacity="0.55" />

      <rect x="476" y="258" width="84" height="44" rx="8" fill="var(--color-primary-300)" fillOpacity="0.18" stroke="var(--color-primary-300)" />
      <rect x="486" y="272" width="44" height="7" rx="3.5" fill="var(--color-primary-300)" />
      <rect x="486" y="285" width="34" height="6" rx="3" fill="var(--color-primary-300)" fillOpacity="0.55" />

      <rect x="200" y="258" width="84" height="44" rx="8" fill="var(--color-primary-300)" fillOpacity="0.1" stroke="var(--color-border-hi)" strokeDasharray="4 4" />

      {/* Solver badge: conflict-free result */}
      <circle cx="536" cy="120" r="30" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-signal-400)" strokeWidth="2" />
      <path d="M523 120 l9 9 18 -19" stroke="var(--color-signal-400)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
