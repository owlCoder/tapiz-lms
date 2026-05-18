export function BentoSection() {
  return (
    <section style={{ background: "var(--color-ink-100)" }} className="py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <div className="text-center mb-12">
          <div className="kicker text-primary-300 mb-3">// kako radi</div>
          <h2 className="font-display text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.03em] leading-tight text-txt-1">
            Brzo. Precizno. Bez papira.
          </h2>
        </div>

        {/* Top row: 2 wide + 1 tall */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">

          {/* QR card — spans 2 cols */}
          <div
            className="lg:col-span-2 relative overflow-hidden p-8"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #378ADD60, transparent)" }} />
            <div className="mb-6">
              <span className="text-[10px] font-bold tracking-widest" style={{ color: "#378ADD" }}>QR PRISUSTVO</span>
              <h3 className="font-display text-2xl font-bold tracking-tight text-txt-1 mt-1">Evidencija za 2 sekunde.</h3>
              <p className="text-sm text-txt-3 mt-2 max-w-md leading-relaxed">
                Asistent pokrene sesiju jednim klikom. QR kod se osvežava svakih 30 sekundi — student skenira, prisustvo je potvrđeno. Nema papira, nema greške.
              </p>
            </div>
            {/* Visual */}
            <div className="flex items-end gap-6">
              <div className="flex flex-col gap-1.5">
                {[92, 78, 95, 88, 100, 74, 96].map((v, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="text-[10px] font-mono w-14 text-right" style={{ color: "var(--color-txt-4)" }}>
                      {["Pon", "Uto", "Sre", "Čet", "Pet", "Sub", "Ned"][i]}
                    </div>
                    <div className="h-4 rounded-none" style={{ width: `${v * 1.6}px`, background: `#378ADD${Math.round(v * 2.2).toString(16)}`, minWidth: 8 }} />
                    <div className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>{v}%</div>
                  </div>
                ))}
              </div>
              <div className="ml-auto text-right">
                <div className="font-display text-[4rem] font-black leading-none" style={{ color: "#378ADD" }}>2s</div>
                <div className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>prosečno skeniranje</div>
              </div>
            </div>
          </div>

          {/* Rolling QR card — tall */}
          <div
            className="relative overflow-hidden p-8 flex flex-col justify-between"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", minHeight: 280 }}
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #534AB760, transparent)" }} />
            <div>
              <span className="text-[10px] font-bold tracking-widest" style={{ color: "#534AB7" }}>BEZBEDNOST</span>
              <h3 className="font-display text-xl font-bold tracking-tight text-txt-1 mt-1 mb-2">QR koji se ne može zloupotrebiti.</h3>
              <p className="text-sm text-txt-3 leading-relaxed">Svaki kod je jedinstven, vremenski ograničen i vezan za konkretan termin. Kopiranje i deljenje ne funkcioniše.</p>
            </div>
            {/* Timer visual */}
            <div className="mt-6 flex flex-col gap-2">
              <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>
                <span>Osvežavanje koda</span><span style={{ color: "#534AB7" }}>30s</span>
              </div>
              <div className="h-1.5 w-full" style={{ background: "var(--color-ink-400)" }}>
                <div className="h-full" style={{ width: "45%", background: "#534AB7" }} />
              </div>
              <div className="flex items-center justify-between text-[11px] font-mono" style={{ color: "var(--color-txt-4)" }}>
                <span>2FA aktivnih naloga</span><span style={{ color: "#534AB7" }}>98%</span>
              </div>
              <div className="h-1.5 w-full" style={{ background: "var(--color-ink-400)" }}>
                <div className="h-full" style={{ width: "98%", background: "#534AB7" }} />
              </div>
            </div>
          </div>
        </div>

        {/* Bottom row: 3 equal */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

          <div
            className="relative overflow-hidden p-7"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #1D9E7560, transparent)" }} />
            <span className="text-[10px] font-bold tracking-widest" style={{ color: "#1D9E75" }}>ANALITIKA</span>
            <div className="font-display text-[3.5rem] font-black leading-none mt-2 mb-1" style={{ color: "#1D9E75" }}>10k+</div>
            <div className="text-sm font-medium text-txt-1 mb-2">Studenata na platformi</div>
            <p className="text-xs text-txt-4 leading-relaxed">Trendovi prisustva, bodovne distribucije i individualni napredak — sve u realnom vremenu.</p>
          </div>

          <div
            className="relative overflow-hidden p-7"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #BA751760, transparent)" }} />
            <span className="text-[10px] font-bold tracking-widest" style={{ color: "#BA7517" }}>BODOVANJE</span>
            <div className="font-display text-[3.5rem] font-black leading-none mt-2 mb-1" style={{ color: "#BA7517" }}>CSV</div>
            <div className="text-sm font-medium text-txt-1 mb-2">Direktan export</div>
            <p className="text-xs text-txt-4 leading-relaxed">Bodovne tabele sa auto-formulama, pragom za prolaz i jednim klikom do Excel ili PDF izveštaja.</p>
          </div>

          <div
            className="relative overflow-hidden p-7"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)" }}
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, #D4537E60, transparent)" }} />
            <span className="text-[10px] font-bold tracking-widest" style={{ color: "#D4537E" }}>DOSTUPNOST</span>
            <div className="font-display text-[3.5rem] font-black leading-none mt-2 mb-1" style={{ color: "#D4537E" }}>24/7</div>
            <div className="text-sm font-medium text-txt-1 mb-2">Uvek dostupno</div>
            <p className="text-xs text-txt-4 leading-relaxed">Bez instalacije. Radi u svakom pretraživaču — desktop, tablet, mobilni. Podaci su tu odmah.</p>
          </div>
        </div>

      </div>
    </section>
  );
}
