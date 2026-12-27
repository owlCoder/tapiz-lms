import { ArtFrame } from "./ArtFrame";

export function TopMenuIllustration() {
  return (
    <ArtFrame>
      <rect x="40" y="32" width="560" height="56" rx="14" fill="var(--color-ink-200)" />
      <rect x="58" y="46" width="28" height="28" rx="8" fill="var(--tapiz-accent)" />
      {[0, 1, 2, 3].map((tab) => (
        <rect key={tab} x={108 + tab * 88} y="46" width="76" height="28" rx="9" fill={tab === 1 ? "var(--color-txt-1)" : "var(--color-ink-300)"} />
      ))}
      <rect x="554" y="46" width="28" height="28" rx="8" fill="var(--color-ink-400)" />
      <rect x="196" y="100" width="300" height="150" rx="14" fill="var(--color-ink-200)" />
      <path d="M346 116v118" stroke="var(--color-border)" strokeWidth="2" />
      {[0, 1].map((column) => (
        <g key={column} transform={`translate(${216 + column * 150} 118)`}>
          <rect width="54" height="7" rx="3.5" fill="var(--color-txt-4)" />
          {[0, 1, 2].map((row) => (
            <g key={row} transform={`translate(0 ${24 + row * 32})`}>
              <rect width="18" height="18" rx="5" fill={column === 0 && row === 0 ? "var(--tapiz-accent)" : "var(--color-ink-400)"} />
              <rect x="28" y="5" width={72 - row * 9} height="8" rx="4" fill="var(--color-txt-1)" />
            </g>
          ))}
        </g>
      ))}
    </ArtFrame>
  );
}
