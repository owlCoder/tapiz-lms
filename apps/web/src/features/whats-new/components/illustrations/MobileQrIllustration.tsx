/** Release 2.161026: students reach QR scan and their own QR from a raised bottom-bar action. */
export function MobileQrIllustration() {
  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Phone */}
      <rect x="226" y="36" width="188" height="300" rx="30" fill="var(--color-border-hi)" />
      <rect x="234" y="44" width="172" height="284" rx="24" fill="var(--tapiz-bg-surface)" />
      <rect x="296" y="52" width="48" height="8" rx="4" fill="var(--color-border-hi)" />

      {/* Screen content */}
      <rect x="250" y="76" width="140" height="56" rx="12" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="262" y="90" width="58" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="262" y="108" width="96" height="6" rx="3" fill="var(--color-border)" />
      <rect x="250" y="142" width="140" height="44" rx="12" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="262" y="156" width="80" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="262" y="168" width="110" height="5" rx="2.5" fill="var(--color-border)" />
      <rect x="250" y="196" width="140" height="44" rx="12" fill="var(--tapiz-bg-surface-muted)" />
      <rect x="262" y="210" width="70" height="6" rx="3" fill="var(--color-border-hi)" />

      {/* Bottom bar */}
      <rect x="244" y="270" width="152" height="46" rx="14" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="258" y="286" width="14" height="14" rx="4" fill="var(--color-border-hi)" />
      <rect x="286" y="286" width="14" height="14" rx="4" fill="var(--color-border-hi)" />
      <rect x="340" y="286" width="14" height="14" rx="3" fill="var(--color-border-hi)" />
      <rect x="368" y="286" width="14" height="14" rx="4" fill="var(--color-border-hi)" />

      {/* Raised QR scan action */}
      <circle cx="320" cy="266" r="24" fill="var(--color-primary-300)" stroke="var(--tapiz-bg-surface)" strokeWidth="5" />
      <path d="M309 260 v-5 a3 3 0 0 1 3 -3 h5 M323 252 h5 a3 3 0 0 1 3 3 v5 M331 272 v5 a3 3 0 0 1 -3 3 h-5 M317 280 h-5 a3 3 0 0 1 -3 -3 v-5" stroke="var(--tapiz-bg-surface)" strokeWidth="3" strokeLinecap="round" />

      {/* Thumb reach arc */}
      <path d="M470 330 C 470 250, 410 210, 352 232" stroke="var(--color-primary-300)" strokeWidth="3" strokeDasharray="7 7" strokeLinecap="round" />
      <circle cx="470" cy="318" r="22" fill="var(--color-primary-300)" fillOpacity="0.14" stroke="var(--color-primary-300)" />

      {/* Personal QR card */}
      <rect x="62" y="96" width="132" height="150" rx="16" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="84" y="116" width="88" height="88" rx="8" fill="var(--tapiz-bg-surface)" stroke="var(--color-border-hi)" />
      {[0, 1, 2, 3, 4, 5].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => ((r * 7 + c * 3) % 4 !== 0 ? (
        <rect key={`${r}-${c}`} x={92 + c * 12.5} y={124 + r * 12.5} width="9" height="9" rx="1.5" fill="var(--color-border-hi)" />
      ) : null)))}
      <rect x="92" y="216" width="72" height="7" rx="3.5" fill="var(--color-signal-400)" />
    </svg>
  );
}
