import { useEffect, useRef, useState } from "react";

function useInView(threshold = 0.15) {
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
    <div className="h-1 w-full" style={{ background: "var(--color-ink-400)" }}>
      <div className="h-full transition-all duration-700 ease-out"
        style={{ width: inView ? `${value}%` : "0%", background: color, transitionDelay: `${delay}ms` }} />
    </div>
  );
}

/* Card 1: QR Prisustvo — prisustvo lista kao "Branch Overview" */
function CardQR({ inView }: { inView: boolean }) {
  const rows = [
    { name: "Marko Nikolić",    index: "0023/22", status: "prisutan",  accent: "#1D9E75" },
    { name: "Ana Savić",        index: "0041/23", status: "prisutan",  accent: "#1D9E75" },
    { name: "Jovan Petrović",   index: "0017/22", status: "kasni",     accent: "#BA7517" },
    { name: "Milica Đorđević",  index: "0058/23", status: "odsutan",   accent: "#D4537E" },
    { name: "Stefan Ilić",      index: "0031/22", status: "prisutan",  accent: "#1D9E75" },
    { name: "Tijana Vukić",     index: "0062/23", status: "prisutan",  accent: "#1D9E75" },
  ];
  return (
    <div className="flex flex-col h-full font-mono text-[11px]">
      <div className="text-[10px] font-bold tracking-widest mb-3" style={{ color: "var(--color-txt-4)" }}>EVIDENCIJA PRISUSTVA</div>
      <div className="flex-1 flex flex-col gap-1 overflow-hidden">
        {rows.map((r, i) => (
          <div
            key={i}
            className="flex items-center justify-between px-2 py-1.5 transition-all duration-500"
            style={{
              background: r.status === "kasni" ? "rgba(186,117,23,0.1)" : r.status === "odsutan" ? "rgba(212,83,126,0.08)" : "var(--color-ink-300)",
              border: `1px solid ${r.status === "kasni" ? "rgba(186,117,23,0.25)" : r.status === "odsutan" ? "rgba(212,83,126,0.2)" : "var(--color-border)"}`,
              opacity: inView ? 1 : 0,
              transform: inView ? "translateX(0)" : "translateX(-12px)",
              transitionDelay: `${i * 70}ms`,
            }}
          >
            <span style={{ color: "var(--color-txt-2)" }}>{r.name}</span>
            <span style={{ color: "var(--color-txt-4)" }}>{r.index}</span>
            <span className="font-bold text-[10px]" style={{ color: r.accent }}>{r.status}</span>
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-1.5">
        <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
        <span style={{ color: "var(--color-txt-4)" }}>4 prisutna · 1 kasni · 1 odsutan</span>
      </div>
    </div>
  );
}

/* Card 2: Bodovne tabele — kao "Manage API Keys" */
function CardBodovi({ inView }: { inView: boolean }) {
  const rows = [
    { predmet: "Matematika 2",  bodovi: "68/100", status: "položen",  accent: "#1D9E75" },
    { predmet: "Fizika",        bodovi: "41/80",  status: "u toku",   accent: "#BA7517" },
    { predmet: "Programiranje", bodovi: "91/100", status: "položen",  accent: "#1D9E75" },
    { predmet: "Baze podataka", bodovi: "12/100", status: "nije pao", accent: "#D4537E" },
    { predmet: "Mreže",         bodovi: "55/80",  status: "položen",  accent: "#1D9E75" },
  ];
  return (
    <div className="flex flex-col h-full font-mono text-[11px]">
      <div className="text-[10px] font-bold tracking-widest mb-3" style={{ color: "var(--color-txt-4)" }}>BODOVNE TABELE</div>
      <div className="flex flex-col gap-0 overflow-hidden" style={{ border: "1px solid var(--color-border)" }}>
        <div className="grid px-2 py-1.5" style={{ gridTemplateColumns: "2fr 1fr 1.1fr", background: "var(--color-ink-400)", borderBottom: "1px solid var(--color-border)" }}>
          <span style={{ color: "var(--color-txt-4)" }}>predmet</span>
          <span style={{ color: "var(--color-txt-4)" }}>bodovi</span>
          <span style={{ color: "var(--color-txt-4)" }}>status</span>
        </div>
        {rows.map((r, i) => (
          <div
            key={i}
            className="grid px-2 py-1.5 transition-all duration-500"
            style={{
              gridTemplateColumns: "2fr 1fr 1.1fr",
              borderBottom: i < rows.length - 1 ? "1px solid var(--color-border)" : "none",
              background: "var(--color-ink-300)",
              opacity: inView ? 1 : 0,
              transitionDelay: `${i * 60}ms`,
            }}
          >
            <span className="truncate pr-1" style={{ color: "var(--color-txt-2)" }}>{r.predmet}</span>
            <span style={{ color: "var(--color-txt-1)" }}>{r.bodovi}</span>
            <span className="font-bold" style={{ color: r.accent }}>{r.status}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/* Card 3: QR security visual — kao "Control Plane" */
function CardQRVisual({ inView }: { inView: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center h-full gap-4">
      {/* QR frame like unkey control plane */}
      <div className="relative" style={{ opacity: inView ? 1 : 0, transition: "opacity 0.6s ease", transitionDelay: "200ms" }}>
        {/* Outer frame corners */}
        <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2" style={{ borderColor: "var(--color-primary-300)" }} />
        <div className="absolute -top-2 -right-2 w-4 h-4 border-t-2 border-r-2" style={{ borderColor: "var(--color-primary-300)" }} />
        <div className="absolute -bottom-2 -left-2 w-4 h-4 border-b-2 border-l-2" style={{ borderColor: "var(--color-primary-300)" }} />
        <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2" style={{ borderColor: "var(--color-primary-300)" }} />
        {/* QR body */}
        <div className="w-28 h-28 flex items-center justify-center" style={{ background: "var(--color-ink-300)", border: "1px solid var(--color-border)" }}>
          <svg width="72" height="72" viewBox="0 0 24 24" fill="none" style={{ color: "var(--color-txt-1)" }}>
            <rect x="3" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="5" y="5" width="3" height="3" fill="currentColor" />
            <rect x="14" y="3" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="16" y="5" width="3" height="3" fill="currentColor" />
            <rect x="3" y="14" width="7" height="7" rx="1" stroke="currentColor" strokeWidth="1.5" />
            <rect x="5" y="16" width="3" height="3" fill="currentColor" />
            <path d="M14 14h.01M18 14h.01M14 18h.01M18 18h.01M16 16h.01" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          </svg>
        </div>
      </div>
      {/* Timer */}
      <div className="w-full font-mono text-[10px]" style={{ opacity: inView ? 1 : 0, transition: "opacity 0.6s ease 0.4s" }}>
        <div className="flex justify-between mb-1" style={{ color: "var(--color-txt-4)" }}>
          <span>osvežava se za</span><span style={{ color: "var(--color-primary-300)" }}>18s</span>
        </div>
        <AnimatedBar value={60} color="var(--color-primary-300)" delay={500} inView={inView} />
      </div>
      <div className="font-mono text-[10px] text-center" style={{ color: "var(--color-txt-4)" }}>
        Jedinstven · Vremenski ograničen<br />Vezan za termin i studenta
      </div>
    </div>
  );
}

/* Card 4: Usage/Analytics — kao "Usage 30 Days" */
function CardAnalitika({ inView }: { inView: boolean }) {
  const bars = [82, 91, 74, 95, 88, 100, 78, 93, 86, 97, 72, 89];
  const weeks = ["1n", "2n", "3n", "4n", "5n"];
  return (
    <div className="flex flex-col h-full font-mono text-[11px]">
      <div className="text-[10px] font-bold tracking-widest mb-1" style={{ color: "var(--color-txt-4)" }}>PRISUSTVO · 30 DANA</div>
      <div className="font-display text-4xl font-black mb-4" style={{ color: "var(--color-txt-1)", lineHeight: 1 }}>
        {inView ? "94%" : "—"}
      </div>
      {/* Bar chart */}
      <div className="flex items-end gap-1 flex-1" style={{ minHeight: 80 }}>
        {bars.map((v, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-1">
            <div className="w-full transition-all duration-500 ease-out"
              style={{
                height: inView ? `${v * 0.8}px` : "0px",
                background: i === bars.length - 4 ? "var(--color-primary-300)" : "var(--color-ink-400)",
                transitionDelay: `${i * 40}ms`,
                minHeight: 2,
              }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between mt-2">
        {weeks.map((w) => (
          <span key={w} style={{ color: "var(--color-txt-4)" }}>{w}</span>
        ))}
      </div>
    </div>
  );
}

export function BentoSection() {
  const { ref: sectionRef, inView } = useInView(0.1);

  const CARDS = [
    {
      title: "Evidencija prisustva",
      accent: "#378ADD",
      sub: "Brže. Student skenira QR i za 2 sekunde je evidentiran. Vidite ko je prisutan, ko kasni, ko nije.",
      content: <CardQR inView={inView} />,
    },
    {
      title: "Bodovne tabele",
      accent: "#BA7517",
      sub: "Preciznije. Direktan unos, automatski zbir, prag za prolaz i CSV/PDF export jednim klikom.",
      content: <CardBodovi inView={inView} />,
    },
    {
      title: "Rolling QR zaštita",
      accent: "#534AB7",
      sub: "Sigurnije. QR koji se ne može kopirati ni zloupotrebiti — osvežava se svakih 30 sekundi.",
      content: <CardQRVisual inView={inView} />,
    },
    {
      title: "Analitika prisustva",
      accent: "#1D9E75",
      sub: "Vidljivije. Trendovi prisustva, bodovne distribucije i napredak svakog studenta — odmah.",
      content: <CardAnalitika inView={inView} />,
    },
  ];

  return (
    <section ref={sectionRef} style={{ background: "var(--color-ink-100)" }} className="py-24 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        {/* Header — unkey left-aligned style */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16 items-end">
          <div>
            <div className="kicker text-primary-300 mb-4">// kako radi</div>
            <h2 className="font-display text-[clamp(2rem,4.5vw,3.5rem)] font-bold tracking-[-0.04em] leading-[1.02] text-txt-1">
              Digitalizujte evidenciju<br />
              <span className="shimmer-text">jednim klikom.</span>
            </h2>
          </div>
          <div>
            <p className="text-base leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
              Prestanite da skupljate papire i unosite podatke ručno. Tapiz automatizuje evidenciju prisustva i bodova — od asistenta do dekanata.
            </p>
          </div>
        </div>

        {/* 4-card grid like unkey */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px" style={{ background: "var(--color-border)", border: "1px solid var(--color-border)" }}>
          {CARDS.map((card, i) => (
            <div
              key={i}
              className="beam-card group relative overflow-hidden flex flex-col transition-colors duration-200 min-w-0"
              style={{ background: "var(--color-ink-200)" }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "var(--color-ink-300)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "var(--color-ink-200)")}
            >
              {/* Top accent */}
              <div className="h-px w-full" style={{ background: `linear-gradient(90deg, transparent, ${card.accent}80, transparent)` }} />

              {/* Visual area */}
              <div className="relative p-6 flex-1 flex flex-col" style={{ minHeight: 240 }}>
                {/* Corner accent like unkey */}
                <div className="absolute top-3 right-3 w-4 h-4 opacity-60" style={{ background: card.accent }} />
                {card.content}
              </div>

              {/* Bottom text */}
              <div className="p-5 pt-0" style={{ borderTop: "1px solid var(--color-border)" }}>
                <div className="text-sm font-bold mb-1" style={{ color: "var(--color-txt-1)" }}>{card.title}.</div>
                <div className="text-xs leading-relaxed" style={{ color: "var(--color-txt-4)" }}>{card.sub}</div>
              </div>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
