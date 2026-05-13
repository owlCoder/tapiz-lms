// components/landing/HowItWorks.tsx
import React from "react";

const STEPS = [
  {
    accent: "#378ADD",
    tag: "ASISTENT",
    title: "Kreirajte sesiju",
    body: "Otvorite predmet, kliknite na dugme i QR kod je spreman. Kod se osvežava svakih 30 sekundi — bez ponavljanja i zloupotrebe.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
        <rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
        <rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.7" fill="none" />
        <rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" />
        <polyline points="14,16 16,18 20,13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  {
    accent: "#1D9E75",
    tag: "STUDENT",
    title: "Skeniranje za 2s",
    body: "Student otvori Tapiz, usmeri kameru i prisustvo je evidentirano. Bez čekanja, bez papira, bez grešaka pri prepisivanju.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <rect x="5" y="2" width="14" height="20" rx="3" stroke="currentColor" strokeWidth="1.7" fill="none" />
        <circle cx="12" cy="17" r="1.2" fill="currentColor" />
        <path d="M9 7h6M9 10h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  {
    accent: "#BA7517",
    tag: "ODMAH DOSTUPNO",
    title: "Podaci su tu",
    body: "Prisustvo, bodovi i statistike ažuriraju se u realnom vremenu. Asistent vidi ko je prisutan, student vidi sopstveni napredak.",
    icon: (
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M3 3v18h18" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M7 16l4-5 4 3 5-6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
];

export function HowItWorks() {
  return (
    <section className="bg-[#040b16] pb-16 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="text-center mb-14">
          <span className="inline-block text-xs font-bold tracking-wider text-[#378ADD] mb-3 px-3 py-1 rounded-full bg-[rgba(55,138,221,0.1)] border border-[rgba(55,138,221,0.2)]">
            KAKO RADI
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            Tri koraka do potpune digitalizacije.
          </h2>
          <p className="text-base text-white/50 max-w-md mx-auto">
            Od kreiranja sesije do pregleda rezultata — sve u manje od minute.
          </p>
        </div>

        {/* ── Desktop layout: flex sa connectorima između — nikad ne prelaze ikone ── */}
        <div className="hidden md:flex items-start">
          {STEPS.map((step, i) => (
            <React.Fragment key={i}>
              {/* Connector line između koraka — pt-7 = vertikalni centar ikonice (h-14/2 = 28px) */}
              {i > 0 && (
                <div className="flex-none pt-7 px-3">
                  <div className="w-10 h-px"
                    style={{ background: `linear-gradient(90deg, ${STEPS[i - 1].accent}60, ${step.accent}60)` }} />
                </div>
              )}

              {/* Step card */}
              <div className="flex-1 flex flex-col items-start">
                {/* Icon */}
                <div className="relative flex items-center justify-center w-14 h-14 rounded-2xl mb-5 shrink-0"
                  style={{
                    background: `${step.accent}1a`,
                    border: `1px solid ${step.accent}38`,
                    backgroundColor: "#040b16",
                    backgroundImage: `radial-gradient(circle at center, ${step.accent}22, transparent 80%)`,
                  }}>
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-[9px] font-black flex items-center justify-center"
                    style={{ background: step.accent, color: "#000" }}>
                    {i + 1}
                  </span>
                  <span style={{ color: step.accent }}>{step.icon}</span>
                </div>

                {/* Content */}
                <span className="inline-block text-[10px] font-bold tracking-wider mb-2 px-2 py-0.5 rounded-full"
                  style={{ color: step.accent, background: `${step.accent}15` }}>
                  {step.tag}
                </span>
                <h3 className="text-xl font-bold text-white mb-2 tracking-tight">{step.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed pr-4">{step.body}</p>
              </div>
            </React.Fragment>
          ))}
        </div>

        {/* ── Mobile layout: vertikalni stack ── */}
        <div className="md:hidden space-y-8">
          {STEPS.map((step, i) => (
            <div key={i} className="flex gap-4 items-start">
              {/* Left: number + optional vertical line */}
              <div className="flex flex-col items-center shrink-0">
                <div className="relative flex items-center justify-center w-12 h-12 rounded-2xl"
                  style={{
                    backgroundColor: "#040b16",
                    backgroundImage: `radial-gradient(circle at center, ${step.accent}22, transparent 80%)`,
                    border: `1px solid ${step.accent}38`,
                  }}>
                  <span className="absolute -top-2 -right-2 w-5 h-5 rounded-full text-[9px] font-black flex items-center justify-center"
                    style={{ background: step.accent, color: "#000" }}>
                    {i + 1}
                  </span>
                  <span style={{ color: step.accent }}>{step.icon}</span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className="w-px flex-1 mt-3" style={{ background: `${step.accent}30`, minHeight: "2rem" }} />
                )}
              </div>

              {/* Right: content */}
              <div className="flex-1 pt-1">
                <span className="inline-block text-[10px] font-bold tracking-wider mb-1.5 px-2 py-0.5 rounded-full"
                  style={{ color: step.accent, background: `${step.accent}15` }}>
                  {step.tag}
                </span>
                <h3 className="text-lg font-bold text-white mb-1.5 tracking-tight">{step.title}</h3>
                <p className="text-sm text-white/50 leading-relaxed">{step.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Bottom highlight bar */}
        <div className="mt-14 rounded-2xl border border-white/6 bg-white/2 px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex flex-wrap justify-center sm:justify-start gap-6">
            {[
              { value: "< 2s", label: "vreme skeniranja" },
              { value: "30s",  label: "osvežavanje QR koda" },
              { value: "24/7", label: "dostupnost podataka" },
            ].map((stat) => (
              <div key={stat.label} className="text-center sm:text-left">
                <div className="text-xl font-black text-white tracking-tight">{stat.value}</div>
                <div className="text-[11px] text-white/35 mt-0.5">{stat.label}</div>
              </div>
            ))}
          </div>
          <div className="shrink-0 text-[13px] text-white/40 text-center sm:text-right">
            Nema instalacije. Radi u pretraživaču<br className="hidden sm:block" /> i mobilnoj aplikaciji.
          </div>
        </div>

      </div>
    </section>
  );
}
