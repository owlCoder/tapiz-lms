// WhyTapiz.tsx – comparison table section

const ROWS: [string, boolean, boolean | "partial", boolean | "partial"][] = [
  ["QR prisustvo u realnom vremenu",    true, false,     "partial"],
  ["Bodovne tabele s auto-formulama",   true, false,     "partial"],
  ["Analitika i trendovi",              true, false,     false],
  ["Dvofaktorska autentikacija",        true, false,     true],
  ["CSV / PDF export",                  true, false,     true],
  ["Verzionisanje bodova",              true, false,     false],
  ["Mobilna aplikacija",                true, false,     "partial"],
];

function Cell({ v }: { v: boolean | "partial" }) {
  if (v === true)      return <span className="text-[#1D9E75] text-lg">✓</span>;
  if (v === "partial") return <span className="text-[#BA7517] text-sm font-bold">~</span>;
  return <span className="text-white/20 text-lg">✗</span>;
}

export function WhyTapiz() {
  return (
    <section className="bg-[#030810] py-20 px-6">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <span className="inline-block text-[11px] font-bold tracking-wider text-[#1D9E75] mb-3 px-3 py-1 rounded-full bg-[rgba(29,158,117,0.1)] border border-[rgba(29,158,117,0.25)]">
            POREĐENJE
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black text-white tracking-tight leading-tight"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            Zašto baš Tapiz?
          </h2>
        </div>

        {/* Table – hidden on very small screens, scrollable on mid */}
        <div className="rounded-2xl overflow-hidden border border-white/[0.08] overflow-x-auto">
          {/* Header row */}
          <div className="grid grid-cols-[2fr_1fr_1fr_1fr] bg-white/[0.03] border-b border-white/10 min-w-[480px]">
            <div className="py-4 px-5" />
            {(["Tapiz", "Stare metode", "Kompetitori"] as const).map((h, i) => (
              <div
                key={h}
                className="py-4 px-4 text-center font-bold text-sm border-l border-white/[0.06]"
                style={{
                  color:      i === 0 ? "white" : "rgba(255,255,255,0.4)",
                  background: i === 0 ? "rgba(55,138,221,0.12)" : "transparent",
                  fontFamily: "'DM Sans', sans-serif",
                }}
              >
                {h}
              </div>
            ))}
          </div>

          {/* Data rows */}
          <div className="min-w-[480px]">
            {ROWS.map(([label, tapiz, old, comp], ri) => (
              <div
                key={ri}
                className="grid grid-cols-[2fr_1fr_1fr_1fr] border-b last:border-0 border-white/[0.05]"
                style={{ background: ri % 2 === 0 ? "transparent" : "rgba(255,255,255,0.012)" }}
              >
                <div className="py-3.5 px-5 text-sm text-white/65 font-medium">{label}</div>
                {([tapiz, old, comp] as (boolean | "partial")[]).map((v, ci) => (
                  <div
                    key={ci}
                    className="text-center py-3.5 px-4 border-l border-white/[0.04]"
                    style={{ background: ci === 0 ? "rgba(55,138,221,0.06)" : "transparent" }}
                  >
                    <Cell v={v} />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
