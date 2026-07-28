/**
 * Slide colour palette, shown open and complete over the ribbon — the point of the
 * release being that it is no longer clipped by the toolbar's edge.
 */
export function DeckColorPickerIllustration() {
  const swatches = [
    { x: 212, y: 190, fill: "var(--color-ink-200)" },
    { x: 264, y: 190, fill: "var(--tapiz-bg-surface)" },
    { x: 316, y: 190, fill: "var(--color-primary-300)" },
    { x: 368, y: 190, fill: "var(--color-signal-400)" },
    { x: 212, y: 232, fill: "var(--color-primary-300)" },
    { x: 264, y: 232, fill: "var(--color-signal-400)" },
    { x: 316, y: 232, fill: "var(--color-border-hi)" },
    { x: 368, y: 232, fill: "var(--color-ink-200)" },
  ];

  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Ribbon strip with the colour trigger */}
      <rect x="48" y="52" width="544" height="64" rx="10" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="68" y="70" width="52" height="28" rx="7" fill="var(--color-primary-300)" fillOpacity="0.14" stroke="var(--color-primary-300)" strokeWidth="2" />
      <circle cx="88" cy="84" r="7" fill="var(--color-primary-300)" />
      <path d="M104 81 l5 5 5 -5" stroke="var(--color-primary-300)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <rect x="140" y="78" width="96" height="8" rx="4" fill="var(--color-border-hi)" />
      <rect x="260" y="78" width="64" height="8" rx="4" fill="var(--color-border)" />
      <rect x="352" y="78" width="48" height="8" rx="4" fill="var(--color-border)" />

      {/* The palette itself, overflowing the ribbon instead of being cut off by it */}
      <rect x="188" y="128" width="248" height="188" rx="14" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-primary-300)" strokeWidth="2" />
      <rect x="212" y="150" width="86" height="9" rx="4.5" fill="var(--color-border-hi)" />
      <rect x="212" y="166" width="54" height="6" rx="3" fill="var(--color-border)" />
      <rect x="382" y="146" width="32" height="32" rx="9" fill="var(--color-primary-300)" fillOpacity="0.5" stroke="var(--color-border-hi)" />

      {swatches.map((swatch) => (
        <rect
          key={`${swatch.x}-${swatch.y}`}
          x={swatch.x}
          y={swatch.y}
          width="32"
          height="30"
          rx="8"
          fill={swatch.fill}
          stroke="var(--color-border)"
        />
      ))}

      {/* HEX row, the palette's last element — visible proof nothing is clipped */}
      <rect x="212" y="278" width="140" height="24" rx="7" fill="var(--tapiz-bg-surface-muted)" stroke="var(--color-border)" />
      <rect x="224" y="287" width="58" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="364" y="278" width="50" height="24" rx="7" fill="var(--color-primary-300)" fillOpacity="0.16" stroke="var(--color-primary-300)" />
      <path d="M381 290 l6 6 12 -13" stroke="var(--color-primary-300)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />

      {/* Canvas peeking behind the open palette */}
      <rect x="460" y="128" width="132" height="188" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="480" y="150" width="76" height="10" rx="5" fill="var(--color-primary-300)" />
      <rect x="480" y="170" width="92" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="480" y="184" width="64" height="6" rx="3" fill="var(--color-border)" />
      <circle cx="526" cy="248" r="34" fill="var(--color-signal-400)" fillOpacity="0.16" stroke="var(--color-signal-400)" />
    </svg>
  );
}
