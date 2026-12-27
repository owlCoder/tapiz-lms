import { ArtFrame } from "./ArtFrame";

export function DayViewIllustration() {
  return (
    <ArtFrame>
      {Array.from({ length: 7 }, (_, day) => (
        <g key={day} transform={`translate(${72 + day * 72} 28)`}>
          <rect width="60" height="62" rx="12" fill={day === 2 ? "var(--color-txt-1)" : "var(--color-ink-200)"} />
          <rect x="18" y="14" width="24" height="8" rx="4" fill="var(--color-txt-4)" />
          <circle cx="30" cy="42" r="6" fill={day === 2 ? "var(--tapiz-accent)" : day === 4 ? "var(--color-signal-400)" : "var(--color-border-hi)"} />
        </g>
      ))}
      <rect x="72" y="108" width="296" height="146" rx="14" fill="var(--color-ink-200)" />
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(92 ${126 + row * 40})`}>
          <rect width="30" height="30" rx="8" fill={row === 1 ? "var(--color-cat-violet)" : "var(--color-ink-400)"} />
          <rect x="44" y="4" width={170 - row * 24} height="9" rx="4.5" fill="var(--color-txt-1)" />
          <rect x="44" y="19" width={110 + row * 18} height="7" rx="3.5" fill="var(--color-border-hi)" />
        </g>
      ))}
      <rect x="384" y="108" width="180" height="146" rx="14" fill="var(--tapiz-accent)" />
      <rect x="404" y="128" width="58" height="20" rx="10" fill="#101112" />
      <rect x="404" y="166" width="132" height="12" rx="6" fill="#101112" />
      <rect x="404" y="186" width="94" height="9" rx="4.5" fill="#101112" opacity="0.55" />
      <rect x="404" y="212" width="140" height="28" rx="9" fill="#101112" />
    </ArtFrame>
  );
}
