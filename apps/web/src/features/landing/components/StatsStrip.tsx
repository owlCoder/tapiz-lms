// StatsStrip.tsx – animated statistics bar on the landing page

const STATS = [
  { value: "10,000+", label: "Studenata na platformi" },
  { value: "98.7%",   label: "Preciznost evidencije" },
  { value: "2s",      label: "Prosečno vreme skeniranja" },
  { value: "40+",     label: "Aktivnih fakulteta" },
];

export function StatsStrip() {
  return (
    <div style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)", borderBottom: "1px solid var(--color-border)" }} className="py-7 px-6">
      <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
        {STATS.map((s, i) => (
          <div key={i} className="text-center">
            <div className="text-[clamp(1.6rem,3vw,2.25rem)] font-black tracking-tight leading-none"
              style={{ color: "var(--color-txt-1)" }}>
              {s.value}
            </div>
            <div className="text-xs mt-1.5 font-medium" style={{ color: "var(--color-txt-3)" }}>{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
