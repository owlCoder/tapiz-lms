import { ArtFrame } from "./ArtFrame";

export function OpenSourceIllustration() {
  return (
    <ArtFrame>
      <rect x="180" y="40" width="280" height="200" rx="18" fill="var(--color-ink-200)" stroke="var(--color-border)" />
      <path d="M276 108l-32 32 32 32M364 108l32 32-32 32" fill="none" stroke="var(--color-txt-1)" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M338 96l-36 88" stroke="var(--color-signal-400)" strokeWidth="9" strokeLinecap="round" />
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(64 ${76 + row * 50})`}>
          <rect width="76" height="28" rx="14" fill="var(--color-ink-200)" stroke="var(--color-border)" />
          <circle cx="56" cy="14" r="9" fill="var(--tapiz-accent)" />
        </g>
      ))}
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(500 ${76 + row * 50})`}>
          <rect width="76" height="28" rx="14" fill="var(--color-ink-200)" stroke="var(--color-border)" />
          <path d="M28 14l7 7 13-14" fill="none" stroke="var(--color-txt-1)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
    </ArtFrame>
  );
}
