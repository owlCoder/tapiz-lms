import { useEffect, useRef, useState } from "react";

function useInView(threshold = 0.2) {
  const ref = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setInView(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return { ref, inView };
}

function AnimatedBar({ value, color, delay = 0, inView }: { value: number; color: string; delay?: number; inView: boolean }) {
  return (
    <div className="h-1.5 w-full" style={{ background: "var(--color-ink-400)" }}>
      <div className="h-full transition-all duration-700 ease-out"
        style={{ width: inView ? `${value}%` : "0%", background: color, transitionDelay: `${delay}ms` }} />
    </div>
  );
}

function AnimatedCount({ to, suffix = "", color, inView }: { to: number | string; suffix?: string; color: string; inView: boolean }) {
  const [val, setVal] = useState(0);
  const isNum = typeof to === "number";
  useEffect(() => {
    if (!inView || !isNum) return;
    let start = 0;
    const end = to as number;
    const dur = 900;
    const step = (end / dur) * 16;
    const timer = setInterval(() => {
      start += step;
      if (start >= end) { setVal(end); clearInterval(timer); }
      else setVal(Math.floor(start));
    }, 16);
    return () => clearInterval(timer);
  }, [inView, to, isNum]);
  return (
    <span className="font-display text-[3.5rem] font-black leading-none" style={{ color }}>
      {isNum ? val.toLocaleString() : to}{suffix}
    </span>
  );
}

export function BentoSection() {
  const { ref: sectionRef, inView } = useInView(0.15);

  return (
    <section ref={sectionRef} style={{ background: "var(--color-ink-100)" }} className="py-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <div className="text-center mb-12">
          <div className="kicker text-primary-300 mb-3">// kako radi</div>
          <h2 className="font-display text-[clamp(1.8rem,4vw,3rem)] font-bold tracking-[-0.03em] leading-tight text-txt-1">
            Brzo. Precizno.{" "}
            <span className="shimmer-text">Bez papira.</span>
          </h2>
        </div>

        {/* Top row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">

          {/* QR card — 2 cols, beam + scanline */}
          <div
            className="beam-card scanline-card lg:col-span-2 relative overflow-hidden p-8 noise"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", transition: "border-color 0.3s" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#378ADD40")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
          >
            {/* Top gradient line */}
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #378ADD, transparent)" }} />
            {/* Radial glow */}
            <div className="absolute -top-32 -right-32 w-64 h-64 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(55,138,221,0.08) 0%, transparent 70%)" }} />

            <div className="mb-6 relative z-10">
              <span className="text-[10px] font-bold tracking-widest" style={{ color: "#378ADD" }}>QR PRISUSTVO</span>
              <h3 className="font-display text-2xl font-bold tracking-tight text-txt-1 mt-1">Evidencija za 2 sekunde.</h3>
              <p className="text-sm text-txt-3 mt-2 max-w-md leading-relaxed">
                Asistent pokrene sesiju jednim klikom. QR kod se osvežava svakih 30 sekundi — student skenira, prisustvo je potvrđeno. Nema papira, nema greške.
              </p>
            </div>

            <div className="relative z-10 flex items-end gap-6 flex-wrap">
              <div className="flex flex-col gap-1.5 flex-1 min-w-48">
                {[92, 78, 95, 88, 100, 74, 96].map((v, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="text-[10px] font-mono w-8 text-right shrink-0" style={{ color: "var(--color-txt-4)" }}>
                      {["Pon", "Uto", "Sre", "Čet", "Pet", "Sub", "Ned"][i]}
                    </div>
                    <div className="flex-1 h-5 overflow-hidden" style={{ background: "var(--color-ink-400)" }}>
                      <div className="h-full transition-all duration-700 ease-out"
                        style={{ width: inView ? `${v}%` : "0%", background: `#378ADD`, opacity: 0.3 + v / 200, transitionDelay: `${i * 80}ms` }} />
                    </div>
                    <div className="text-[10px] font-mono shrink-0 w-8" style={{ color: "var(--color-txt-4)" }}>{v}%</div>
                  </div>
                ))}
              </div>
              <div className="text-right shrink-0">
                <div className="font-display text-[5rem] font-black leading-none" style={{ color: "#378ADD", animation: inView ? "countUp 0.6s ease both" : "none" }}>2s</div>
                <div className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>prosečno skeniranje</div>
              </div>
            </div>
          </div>

          {/* Security card */}
          <div
            className="beam-card relative overflow-hidden p-8 flex flex-col justify-between noise"
            style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", minHeight: 280, transition: "border-color 0.3s" }}
            onMouseEnter={(e) => (e.currentTarget.style.borderColor = "#534AB740")}
            onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--color-border)")}
          >
            <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, #534AB7, transparent)" }} />
            <div className="absolute -bottom-24 -right-24 w-48 h-48 rounded-full pointer-events-none"
              style={{ background: "radial-gradient(circle, rgba(83,74,183,0.1) 0%, transparent 70%)" }} />

            <div className="relative z-10">
              <span className="text-[10px] font-bold tracking-widest" style={{ color: "#534AB7" }}>BEZBEDNOST</span>
              <h3 className="font-display text-xl font-bold tracking-tight text-txt-1 mt-1 mb-2">QR koji se ne može zloupotrebiti.</h3>
              <p className="text-sm text-txt-3 leading-relaxed">Svaki kod je jedinstven, vremenski ograničen i vezan za konkretan termin.</p>
            </div>

            <div className="relative z-10 mt-6 flex flex-col gap-3">
              {[
                { label: "Osvežavanje koda", value: 100, suffix: "30s", color: "#534AB7", duration: 30 },
                { label: "2FA aktivnih naloga", value: 98, suffix: "98%", color: "#534AB7", duration: 0 },
              ].map((item, i) => (
                <div key={i}>
                  <div className="flex items-center justify-between text-[11px] font-mono mb-1.5" style={{ color: "var(--color-txt-4)" }}>
                    <span>{item.label}</span>
                    <span style={{ color: "#534AB7" }}>{item.suffix}</span>
                  </div>
                  <AnimatedBar value={item.value} color={item.color} delay={i * 200} inView={inView} />
                </div>
              ))}
              {/* Pulsing dot */}
              <div className="flex items-center gap-2 mt-1">
                <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
                <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>SISTEM AKTIVAN</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom row: 3 stat cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            { accent: "#1D9E75", label: "ANALITIKA", to: 10000, suffix: "+", title: "Studenata na platformi", body: "Trendovi prisustva, bodovne distribucije i individualni napredak — sve u realnom vremenu." },
            { accent: "#BA7517", label: "BODOVANJE", to: "CSV", suffix: "", title: "Direktan export", body: "Bodovne tabele sa auto-formulama, pragom za prolaz i jednim klikom do Excel ili PDF izveštaja." },
            { accent: "#D4537E", label: "DOSTUPNOST", to: "24/7", suffix: "", title: "Uvek dostupno", body: "Bez instalacije. Radi u svakom pretraživaču — desktop, tablet, mobilni. Podaci su tu odmah." },
          ].map((card, i) => (
            <div
              key={i}
              className="beam-card relative overflow-hidden p-7 noise"
              style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", transition: "border-color 0.3s, transform 0.3s" }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${card.accent}40`; (e.currentTarget as HTMLElement).style.transform = "translateY(-3px)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = "var(--color-border)"; (e.currentTarget as HTMLElement).style.transform = "translateY(0)"; }}
            >
              <div className="absolute top-0 left-0 right-0 h-px"
                style={{ background: `linear-gradient(90deg, transparent, ${card.accent}, transparent)` }} />
              <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full pointer-events-none"
                style={{ background: `radial-gradient(circle, ${card.accent}12 0%, transparent 70%)` }} />

              <div className="relative z-10">
                <span className="text-[10px] font-bold tracking-widest" style={{ color: card.accent }}>{card.label}</span>
                <div className="mt-2 mb-1" style={{ animationDelay: `${i * 150}ms` }}>
                  <AnimatedCount to={card.to} suffix={card.suffix} color={card.accent} inView={inView} />
                </div>
                <div className="text-sm font-semibold text-txt-1 mb-2">{card.title}</div>
                <p className="text-xs text-txt-4 leading-relaxed">{card.body}</p>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
