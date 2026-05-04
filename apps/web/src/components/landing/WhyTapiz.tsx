// WhyTapiz.tsx – comparison table section, fully responsive

const ROWS: [string, boolean, boolean | "partial", boolean | "partial"][] = [
  ["QR prisustvo u realnom vremenu",   true, false,     "partial"],
  ["Bodovne tabele s auto-formulama",  true, false,     "partial"],
  ["Napredna analitika i trendovi",    true, false,     false],
  ["Dvofaktorska autentikacija",       true, false,     true],
  ["CSV / PDF export",                 true, false,     true],
  ["Verzionisanje bodova",             true, false,     false],
  ["Mobilna aplikacija",               true, false,     "partial"],
];

const COLS = [
  { label: "Tapiz",        color: "white",                   bg: "rgba(55,138,221,0.12)", border: "rgba(55,138,221,0.35)" },
  { label: "Stare metode", color: "rgba(255,255,255,0.38)",  bg: "transparent",           border: "rgba(255,255,255,0.08)" },
  { label: "Kompetitori",  color: "rgba(255,255,255,0.38)",  bg: "transparent",           border: "rgba(255,255,255,0.08)" },
] as const;

function Cell({ v, compact }: { v: boolean | "partial"; compact?: boolean }) {
  if (v === true)      return <span className={`text-[#1D9E75] ${compact ? "text-base" : "text-lg"}`}>✓</span>;
  if (v === "partial") return <span className={`text-[#BA7517] font-bold ${compact ? "text-xs" : "text-sm"}`}>~</span>;
  return <span className={`text-white/20 ${compact ? "text-base" : "text-lg"}`}>✗</span>;
}

export function WhyTapiz() {
  return (
    <section className="bg-[#030810] py-20 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <span className="inline-block text-[11px] font-bold tracking-wider text-[#1D9E75] mb-3 px-3 py-1 rounded-full bg-[rgba(29,158,117,0.1)] border border-[rgba(29,158,117,0.25)]">
            POREĐENJE
          </span>
          <h2 className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black text-white tracking-tight leading-tight"
            style={{ fontFamily: "'DM Sans', sans-serif" }}>
            Zašto baš Tapiz?
          </h2>
          <p className="text-sm text-white/45 mt-3 max-w-sm mx-auto">
            Pogledajte kako se Tapiz poredi sa tradicionalnim metodama i konkurencijom.
          </p>
        </div>

        {/* ── Desktop table (md+) ── */}
        <div className="hidden md:block rounded-2xl overflow-hidden border border-white/8">
          {/* Header row */}
          <div className="grid grid-cols-[2fr_1fr_1fr_1fr] bg-white/3 border-b border-white/10">
            <div className="py-4 px-5" />
            {COLS.map((col, i) => (
              <div key={col.label}
                className="py-4 px-4 text-center font-bold text-sm border-l border-white/6"
                style={{ color: col.color, background: i === 0 ? col.bg : "transparent" }}>
                {col.label}
              </div>
            ))}
          </div>

          {/* Data rows */}
          {ROWS.map(([label, tapiz, old, comp], ri) => (
            <div key={ri}
              className="grid grid-cols-[2fr_1fr_1fr_1fr] border-b last:border-0 border-white/5"
              style={{ background: ri % 2 === 0 ? "transparent" : "rgba(255,255,255,0.012)" }}>
              <div className="py-3.5 px-5 text-sm text-white/65 font-medium">{label}</div>
              {([tapiz, old, comp] as (boolean | "partial")[]).map((v, ci) => (
                <div key={ci}
                  className="text-center py-3.5 px-4 border-l border-white/4"
                  style={{ background: ci === 0 ? "rgba(55,138,221,0.06)" : "transparent" }}>
                  <Cell v={v} />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* ── Mobile layout (< md) ── */}
        <div className="md:hidden space-y-1">
          {/* Column header chips */}
          <div className="grid grid-cols-3 gap-2 mb-5">
            {COLS.map((col) => (
              <div key={col.label}
                className="py-2 px-1 rounded-xl text-center text-[11px] font-bold border leading-tight"
                style={{ color: col.color, background: col.bg, borderColor: col.border }}>
                {col.label}
              </div>
            ))}
          </div>

          {/* Feature rows */}
          <div className="rounded-2xl overflow-hidden border border-white/8">
            {ROWS.map(([label, tapiz, old, comp], ri) => (
              <div key={ri}
                className="px-4 py-3.5 border-b last:border-0 border-white/5"
                style={{ background: ri % 2 === 0 ? "transparent" : "rgba(255,255,255,0.012)" }}>
                <p className="text-[13px] text-white/65 font-medium mb-2.5 leading-snug">{label}</p>
                <div className="grid grid-cols-3 gap-2">
                  {([tapiz, old, comp] as (boolean | "partial")[]).map((v, ci) => (
                    <div key={ci}
                      className="flex justify-center items-center h-8 rounded-lg"
                      style={{ background: ci === 0 ? "rgba(55,138,221,0.1)" : "rgba(255,255,255,0.035)" }}>
                      <Cell v={v} compact />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-5 pt-4 text-[11px] text-white/40">
            <span className="flex items-center gap-1.5"><span className="text-[#1D9E75]">✓</span> Da</span>
            <span className="flex items-center gap-1.5"><span className="text-[#BA7517] font-bold">~</span> Delimično</span>
            <span className="flex items-center gap-1.5"><span className="text-white/25">✗</span> Ne</span>
          </div>
        </div>

      </div>
    </section>
  );
}
