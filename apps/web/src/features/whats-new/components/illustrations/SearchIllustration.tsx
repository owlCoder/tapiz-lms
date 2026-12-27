import { ArtFrame } from "./ArtFrame";

export function SearchIllustration() {
  return (
    <ArtFrame>
      <rect x="130" y="28" width="380" height="224" rx="18" fill="var(--color-ink-200)" />
      <circle cx="166" cy="62" r="10" fill="none" stroke="var(--color-txt-1)" strokeWidth="4" />
      <path d="M173 70l8 8" stroke="var(--color-txt-1)" strokeWidth="4" strokeLinecap="round" />
      <rect x="196" y="56" width="132" height="12" rx="6" fill="var(--color-txt-1)" />
      <rect x="446" y="52" width="44" height="22" rx="6" fill="var(--color-ink-300)" />
      <path d="M130 96h380" stroke="var(--color-border)" strokeWidth="2" />
      {[0, 1, 2, 3].map((tab) => (
        <rect key={tab} x={150 + tab * 68} y="108" width="60" height="22" rx="7" fill={tab === 0 ? "var(--color-txt-1)" : "var(--color-ink-300)"} />
      ))}
      {[0, 1, 2].map((row) => (
        <g key={row} transform={`translate(150 ${142 + row * 34})`}>
          <rect width="340" height="30" rx="8" fill={row === 0 ? "var(--tapiz-accent)" : "transparent"} />
          <rect x="8" y="5" width="20" height="20" rx="6" fill={row === 0 ? "#101112" : "var(--color-ink-400)"} />
          <rect x="40" y="11" width={150 - row * 22} height="8" rx="4" fill={row === 0 ? "#101112" : "var(--color-txt-1)"} />
        </g>
      ))}
    </ArtFrame>
  );
}
