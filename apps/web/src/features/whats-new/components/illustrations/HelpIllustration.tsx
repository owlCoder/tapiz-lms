import { ArtFrame } from "./ArtFrame";

export function HelpIllustration() {
  return (
    <ArtFrame>
      <rect x="60" y="40" width="300" height="86" rx="14" fill="var(--color-ink-200)" />
      <rect x="60" y="142" width="300" height="98" rx="14" fill="var(--color-ink-200)" />
      <rect x="53" y="33" width="314" height="100" rx="19" fill="none" stroke="var(--color-cat-violet)" strokeWidth="5" />
      {[0, 1].map((row) => (
        <g key={row} transform={`translate(80 ${60 + row * 28})`}>
          <rect width="18" height="18" rx="5" fill="var(--color-ink-400)" />
          <rect x="30" y="5" width={180 - row * 46} height="8" rx="4" fill="var(--color-txt-1)" />
        </g>
      ))}
      <rect x="80" y="162" width="200" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="80" y="184" width="150" height="10" rx="5" fill="var(--color-border-hi)" />
      <rect x="384" y="64" width="212" height="164" rx="20" fill="#4f3fc4" />
      <rect x="404" y="84" width="34" height="9" rx="4.5" fill="#fff" opacity="0.7" />
      <rect x="404" y="108" width="140" height="13" rx="6.5" fill="#fff" />
      <rect x="404" y="134" width="170" height="8" rx="4" fill="#fff" opacity="0.7" />
      <rect x="404" y="150" width="124" height="8" rx="4" fill="#fff" opacity="0.7" />
      <rect x="496" y="180" width="80" height="30" rx="15" fill="#fff" />
    </ArtFrame>
  );
}
