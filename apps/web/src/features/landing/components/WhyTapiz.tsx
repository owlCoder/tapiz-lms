const ROWS: [string, string, boolean, boolean | "partial", boolean | "partial"][] = [
  ["QR prisustvo u realnom vremenu",  "Niko u regionu nema rolling QR vezan za studenta",       true, false,     "partial"],
  ["Bodovne tabele sa auto-formulama","Automatski zbir, prag, CSV/PDF export jednim klikom",    true, false,     "partial"],
  ["Napredna analitika i trendovi",   "Dashboard po predmetu, grupi i studentu",                true, false,     false],
  ["Dvofaktorska autentikacija",      "TOTP + recovery kodovi, bez eksternih servisa",          true, false,     true],
  ["Verzionisanje bodova",            "Ko je, kada i šta promenio — uvek vidljivo",             true, false,     false],
  ["Mobilna aplikacija",              "QR skeniranje direktno iz pretraživača, bez instalacije",true, false,     "partial"],
];

const COLS = ["Tapiz", "Stare metode", "Ostali"] as const;

function Dot({ v }: { v: boolean | "partial" }) {
  if (v === true)      return <span className="text-[#1D9E75] text-base font-black">✓</span>;
  if (v === "partial") return <span className="text-[#BA7517] text-xs font-bold">~</span>;
  return <span style={{ color: "var(--color-txt-4)" }} className="text-base">✗</span>;
}

export function WhyTapiz() {
  return (
    <section style={{ background: "var(--color-ink-100)" }} className="py-20 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">

        <div className="mb-12">
          <div className="kicker text-primary-300 mb-3">// poređenje</div>
          <h2 className="font-display text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.03em] leading-tight text-txt-1">
            Zašto baš Tapiz?
          </h2>
          <p className="text-sm mt-3 max-w-md" style={{ color: "var(--color-txt-3)" }}>
            Tapiz radi stvari koje drugi sistemi ne rade — ili rade polovično.
          </p>
        </div>

        {/* Desktop */}
        <div className="hidden md:block overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
          {/* Header */}
          <div className="grid grid-cols-[1fr_180px_1fr_1fr_1fr]" style={{ background: "var(--color-ink-300)", borderBottom: "1px solid var(--color-border)" }}>
            <div className="py-3 px-5 text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-txt-4)" }}>Funkcionalnost</div>
            <div className="py-3 px-4 text-[11px] font-mono uppercase tracking-wider" style={{ color: "var(--color-txt-4)", borderLeft: "1px solid var(--color-border)" }}>Prednost</div>
            {COLS.map((label, i) => (
              <div key={label} className="py-3 px-4 text-center text-[11px] font-mono uppercase tracking-wider font-bold"
                style={{
                  color: i === 0 ? "var(--color-primary-300)" : "var(--color-txt-4)",
                  background: i === 0 ? "color-mix(in srgb, var(--color-primary-300) 6%, transparent)" : "transparent",
                  borderLeft: "1px solid var(--color-border)",
                }}>
                {label}
              </div>
            ))}
          </div>
          {ROWS.map(([label, edge, tapiz, old, comp], ri) => (
            <div key={ri} className="grid grid-cols-[1fr_180px_1fr_1fr_1fr]"
              style={{ borderBottom: ri < ROWS.length - 1 ? "1px solid var(--color-border)" : "none", background: ri % 2 === 0 ? "var(--color-ink-200)" : "var(--color-ink-100)" }}>
              <div className="py-3.5 px-5">
                <div className="text-sm font-medium" style={{ color: "var(--color-txt-2)" }}>{label}</div>
              </div>
              <div className="py-3.5 px-4 text-xs leading-snug" style={{ color: "var(--color-txt-4)", borderLeft: "1px solid var(--color-border)" }}>{edge}</div>
              {([tapiz, old, comp] as (boolean | "partial")[]).map((v, ci) => (
                <div key={ci} className="text-center py-3.5 px-4 flex items-center justify-center"
                  style={{ borderLeft: "1px solid var(--color-border)", background: ci === 0 ? "color-mix(in srgb, var(--color-primary-300) 4%, transparent)" : "transparent" }}>
                  <Dot v={v} />
                </div>
              ))}
            </div>
          ))}
        </div>

        {/* Mobile */}
        <div className="md:hidden space-y-3">
          {ROWS.map(([label, edge, tapiz, old, comp], ri) => (
            <div key={ri} className="p-4" style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}>
              <div className="text-sm font-semibold mb-1" style={{ color: "var(--color-txt-1)" }}>{label}</div>
              <div className="text-[11px] mb-3" style={{ color: "var(--color-txt-4)" }}>{edge}</div>
              <div className="grid grid-cols-3 gap-2">
                {COLS.map((col, ci) => (
                  <div key={ci} className="flex flex-col items-center gap-1 py-2"
                    style={{ background: ci === 0 ? "color-mix(in srgb, var(--color-primary-300) 8%, transparent)" : "var(--color-ink-300)" }}>
                    <Dot v={[tapiz, old, comp][ci] as boolean | "partial"} />
                    <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>{col}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="flex items-center gap-6 mt-6 text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>
          <span className="flex items-center gap-1.5"><span className="text-[#1D9E75]">✓</span> Da</span>
          <span className="flex items-center gap-1.5"><span className="text-[#BA7517] font-bold">~</span> Delimično</span>
          <span className="flex items-center gap-1.5">✗ Ne</span>
        </div>

      </div>
    </section>
  );
}
