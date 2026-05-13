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

const COLS = ["Tapiz", "Stare metode", "Kompetitori"] as const;

function Cell({ v, compact }: { v: boolean | "partial"; compact?: boolean }) {
  if (v === true)      return <span className={`text-[#1D9E75] ${compact ? "text-base" : "text-lg"}`}>✓</span>;
  if (v === "partial") return <span className={`text-[#BA7517] font-bold ${compact ? "text-xs" : "text-sm"}`}>~</span>;
  return <span className={`${compact ? "text-base" : "text-lg"}`} style={{ color: "var(--color-txt-4)" }}>✗</span>;
}

export function WhyTapiz() {
  return (
    <section style={{ background: "var(--color-ink-100)" }} className="pb-16 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">

        {/* Header */}
        <div className="text-center mb-12">
          <span className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#1D9E75", background: "rgba(29,158,117,0.1)", border: "1px solid rgba(29,158,117,0.25)" }}>
            POREĐENJE
          </span>
          <h2 className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}>
            Zašto baš Tapiz?
          </h2>
          <p className="text-sm mt-3 max-w-sm mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Pogledajte kako se Tapiz poredi sa tradicionalnim metodama i konkurencijom.
          </p>
        </div>

        {/* ── Desktop table (md+) ── */}
        <div className="hidden md:block overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
          {/* Header row */}
          <div className="grid grid-cols-[2fr_1fr_1fr_1fr]" style={{ background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border)" }}>
            <div className="py-4 px-5" />
            {COLS.map((label, i) => (
              <div key={label}
                className="py-4 px-4 text-center font-bold text-sm"
                style={{
                  color: i === 0 ? "var(--color-primary-300)" : "var(--color-txt-3)",
                  background: i === 0 ? "color-mix(in srgb, var(--color-primary-300) 8%, transparent)" : "transparent",
                  borderLeft: "1px solid var(--color-border)",
                }}>
                {label}
              </div>
            ))}
          </div>

          {/* Data rows */}
          {ROWS.map(([label, tapiz, old, comp], ri) => (
            <div key={ri}
              className="grid grid-cols-[2fr_1fr_1fr_1fr]"
              style={{
                borderBottom: ri < ROWS.length - 1 ? "1px solid var(--color-border)" : "none",
                background: ri % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)",
              }}>
              <div className="py-3.5 px-5 text-sm font-medium" style={{ color: "var(--color-txt-2)" }}>{label}</div>
              {([tapiz, old, comp] as (boolean | "partial")[]).map((v, ci) => (
                <div key={ci}
                  className="text-center py-3.5 px-4"
                  style={{
                    borderLeft: "1px solid var(--color-border)",
                    background: ci === 0 ? "color-mix(in srgb, var(--color-primary-300) 5%, transparent)" : "transparent",
                  }}>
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
            {COLS.map((label, i) => (
              <div key={label}
                className="py-2 px-1 text-center text-[11px] font-bold leading-tight"
                style={{
                  color: i === 0 ? "var(--color-primary-300)" : "var(--color-txt-3)",
                  background: i === 0 ? "color-mix(in srgb, var(--color-primary-300) 8%, transparent)" : "var(--color-ink-300)",
                  border: `1px solid ${i === 0 ? "color-mix(in srgb, var(--color-primary-300) 30%, transparent)" : "var(--color-border)"}`,
                }}>
                {label}
              </div>
            ))}
          </div>

          {/* Feature rows */}
          <div className="overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
            {ROWS.map(([label, tapiz, old, comp], ri) => (
              <div key={ri}
                className="px-4 py-3.5"
                style={{
                  borderBottom: ri < ROWS.length - 1 ? "1px solid var(--color-border)" : "none",
                  background: ri % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)",
                }}>
                <p className="text-[13px] font-medium mb-2.5 leading-snug" style={{ color: "var(--color-txt-2)" }}>{label}</p>
                <div className="grid grid-cols-3 gap-2">
                  {([tapiz, old, comp] as (boolean | "partial")[]).map((v, ci) => (
                    <div key={ci}
                      className="flex justify-center items-center h-8"
                      style={{ background: ci === 0 ? "color-mix(in srgb, var(--color-primary-300) 8%, transparent)" : "var(--color-ink-300)" }}>
                      <Cell v={v} compact />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Legend */}
          <div className="flex items-center justify-center gap-5 pt-4 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
            <span className="flex items-center gap-1.5"><span className="text-[#1D9E75]">✓</span> Da</span>
            <span className="flex items-center gap-1.5"><span className="text-[#BA7517] font-bold">~</span> Delimično</span>
            <span className="flex items-center gap-1.5" style={{ color: "var(--color-txt-4)" }}>✗ Ne</span>
          </div>
        </div>

      </div>
    </section>
  );
}
