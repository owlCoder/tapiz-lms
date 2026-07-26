export function DecksIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Filmstrip of slides */}
      <rect x="48" y="72" width="80" height="50" rx="8" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="58" y="84" width="40" height="6" rx="3" fill="var(--color-primary-300)" />
      <rect x="58" y="96" width="56" height="4" rx="2" fill="var(--color-border-hi)" />
      <rect x="58" y="105" width="34" height="4" rx="2" fill="var(--color-border-hi)" />

      <rect x="48" y="134" width="80" height="50" rx="8" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="58" y="146" width="34" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="58" y="158" width="56" height="4" rx="2" fill="var(--color-border)" />

      <rect x="48" y="196" width="80" height="50" rx="8" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <circle cx="72" cy="221" r="10" fill="var(--color-signal-400)" fillOpacity="0.4" />
      <rect x="90" y="212" width="28" height="4" rx="2" fill="var(--color-border)" />
      <rect x="90" y="222" width="20" height="4" rx="2" fill="var(--color-border)" />

      <rect x="48" y="258" width="80" height="50" rx="8" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="58" y="270" width="46" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="58" y="282" width="30" height="4" rx="2" fill="var(--color-border)" />

      {/* Main canvas / editor stage */}
      <rect x="156" y="72" width="428" height="236" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />

      <rect x="196" y="112" width="216" height="16" rx="8" fill="var(--color-primary-300)" />
      <rect x="196" y="142" width="300" height="9" rx="4.5" fill="var(--color-border-hi)" />
      <rect x="196" y="160" width="252" height="9" rx="4.5" fill="var(--color-border-hi)" />

      {/* Selected element with handles */}
      <rect x="196" y="198" width="184" height="82" rx="10" fill="var(--color-signal-400)" fillOpacity="0.12" stroke="var(--color-primary-300)" strokeWidth="2" strokeDasharray="6 4" />
      <rect x="216" y="220" width="96" height="7" rx="3.5" fill="var(--color-signal-400)" />
      <rect x="216" y="238" width="140" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="216" y="254" width="112" height="6" rx="3" fill="var(--color-border-hi)" />

      <circle cx="196" cy="198" r="6" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" strokeWidth="2.5" />
      <circle cx="380" cy="198" r="6" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" strokeWidth="2.5" />
      <circle cx="196" cy="280" r="6" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" strokeWidth="2.5" />
      <circle cx="380" cy="280" r="6" fill="var(--tapiz-bg-surface)" stroke="var(--color-primary-300)" strokeWidth="2.5" />

      {/* Shape on the stage */}
      <circle cx="500" cy="228" r="42" fill="var(--color-primary-300)" fillOpacity="0.14" stroke="var(--color-primary-300)" />
      <path d="M488 228 l9 9 20 -22" stroke="var(--color-primary-300)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* Present affordance */}
      <circle cx="540" cy="112" r="20" fill="var(--color-signal-400)" fillOpacity="0.16" stroke="var(--color-signal-400)" />
      <path d="M535 103 l14 9 -14 9 z" fill="var(--color-signal-400)" />
    </svg>
  );
}
