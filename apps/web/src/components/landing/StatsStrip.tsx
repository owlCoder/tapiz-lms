// StatsStrip.tsx – animated statistics bar on the landing page

const STATS = [
  { value: "10,000+", label: "Studenata na platformi" },
  { value: "98.7%",   label: "Preciznost evidencije" },
  { value: "2s",      label: "Prosečno vreme skeniranja" },
  { value: "40+",     label: "Aktivnih fakulteta" },
];

export function StatsStrip() {
  return (
    <div className="bg-white/2.5 border-y border-white/6 py-7 px-6">
      <div className="max-w-5xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
        {STATS.map((s, i) => (
          <div key={i} className="text-center">
            <div
              className="text-[clamp(1.6rem,3vw,2.25rem)] font-black text-white tracking-tight leading-none"
            >
              {s.value}
            </div>
            <div className="text-xs text-white/40 mt-1.5 font-medium">{s.label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
