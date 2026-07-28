/**
 * The ribbon's tab row with Format active, and its three groups laid out on one
 * row — everything on screen at once, which is what the release delivers.
 */
export function DeckFormatTabIllustration() {
  const tabs = [
    { x: 48, width: 74, active: false },
    { x: 130, width: 66, active: false },
    { x: 204, width: 86, active: false },
    { x: 298, width: 72, active: true },
    { x: 378, width: 70, active: false },
  ];

  return (
    <svg width="640" height="360" viewBox="0 0 640 360" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full rounded-lg border border-border">
      <rect width="640" height="360" rx="16" fill="var(--tapiz-bg-surface)" />
      <rect x="24" y="24" width="592" height="312" rx="12" fill="var(--tapiz-bg-surface-muted)" />

      {/* Tab row — the fourth tab is the new one and reads as selected */}
      {tabs.map((tab) => (
        <g key={tab.x}>
          <rect
            x={tab.x}
            y="48"
            width={tab.width}
            height="30"
            rx="8"
            fill={tab.active ? "var(--color-primary-300)" : "var(--tapiz-bg-surface-raised)"}
            fillOpacity={tab.active ? 0.14 : 1}
            stroke={tab.active ? "var(--color-primary-300)" : "var(--color-border)"}
            strokeWidth={tab.active ? 2 : 1}
          />
          <rect
            x={tab.x + 16}
            y="59"
            width={tab.width - 32}
            height="7"
            rx="3.5"
            fill={tab.active ? "var(--color-primary-300)" : "var(--color-border-hi)"}
          />
        </g>
      ))}

      {/* Ribbon body: three groups separated by dividers, none of them cut off */}
      <rect x="48" y="92" width="544" height="112" rx="10" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />

      {/* Group 1 — effects */}
      <rect x="70" y="112" width="28" height="28" rx="8" fill="var(--color-primary-300)" fillOpacity="0.16" stroke="var(--color-primary-300)" />
      <rect x="110" y="120" width="86" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="110" y="134" width="86" height="5" rx="2.5" fill="var(--color-border)" />
      <circle cx="132" cy="136" r="6" fill="var(--color-primary-300)" />
      <rect x="70" y="176" width="126" height="6" rx="3" fill="var(--color-border)" />
      <line x1="216" y1="108" x2="216" y2="188" stroke="var(--color-border)" strokeWidth="1.5" />

      {/* Group 2 — position and size */}
      <rect x="238" y="112" width="72" height="26" rx="7" fill="var(--tapiz-bg-surface-muted)" stroke="var(--color-border)" />
      <rect x="250" y="122" width="30" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="322" y="112" width="72" height="26" rx="7" fill="var(--tapiz-bg-surface-muted)" stroke="var(--color-border)" />
      <rect x="334" y="122" width="30" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="238" y="146" width="72" height="26" rx="7" fill="var(--tapiz-bg-surface-muted)" stroke="var(--color-border)" />
      <rect x="250" y="156" width="30" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="322" y="146" width="72" height="26" rx="7" fill="var(--tapiz-bg-surface-muted)" stroke="var(--color-border)" />
      <rect x="334" y="156" width="30" height="6" rx="3" fill="var(--color-border-hi)" />
      <rect x="238" y="176" width="156" height="6" rx="3" fill="var(--color-border)" />
      <line x1="414" y1="108" x2="414" y2="188" stroke="var(--color-border)" strokeWidth="1.5" />

      {/* Group 3 — transform, the group that used to fall off the edge */}
      <rect x="436" y="118" width="132" height="5" rx="2.5" fill="var(--color-border)" />
      <circle cx="502" cy="120.5" r="7" fill="var(--color-primary-300)" />
      <rect x="436" y="150" width="132" height="5" rx="2.5" fill="var(--color-border)" />
      <circle cx="546" cy="152.5" r="7" fill="var(--color-signal-400)" />
      <rect x="436" y="176" width="132" height="6" rx="3" fill="var(--color-border)" />

      {/* Canvas below, confirming the ribbon fits above it without scrolling */}
      <rect x="48" y="220" width="544" height="96" rx="12" fill="var(--tapiz-bg-surface-raised)" stroke="var(--color-border)" />
      <rect x="76" y="246" width="150" height="12" rx="6" fill="var(--color-primary-300)" />
      <rect x="76" y="272" width="216" height="7" rx="3.5" fill="var(--color-border-hi)" />
      <rect x="420" y="242" width="144" height="52" rx="14" fill="var(--color-primary-300)" fillOpacity="0.14" stroke="var(--color-primary-300)" strokeWidth="2" />
    </svg>
  );
}
