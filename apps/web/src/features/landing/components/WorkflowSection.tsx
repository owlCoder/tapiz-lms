const STEPS = [
  {
    num: "01",
    accent: "#378ADD",
    title: "Registracija",
    body: "Student se registruje koristeći broj indeksa, smer i godinu upisa. Nalog je spreman za upotrebu odmah.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
  },
  {
    num: "02",
    accent: "#1D9E75",
    title: "Upis na predmet",
    body: "Student se upisuje na predmet samostalno ili ga asistent upiše ručno. Grupisanje po smeru i godini je automatsko.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <line x1="12" y1="9" x2="16" y2="9" /><line x1="12" y1="13" x2="16" y2="13" />
      </svg>
    ),
  },
  {
    num: "03",
    accent: "#BA7517",
    title: "QR sesija",
    body: "Asistent pokrene sesiju jednim klikom. QR kod se prikazuje na projekciji i osvežava svakih 30 sekundi.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <path d="M14 14h.01M18 14h.01M14 18h.01M18 18h.01M16 16h.01" strokeWidth="2.2" />
      </svg>
    ),
  },
  {
    num: "04",
    accent: "#D4537E",
    title: "Skeniranje",
    body: "Student otvori Tapiz i usmeri kameru. Za manje od 2 sekunde prisustvo je potvrđeno i prikazano asistentu.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
        <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
      </svg>
    ),
  },
  {
    num: "05",
    accent: "#534AB7",
    title: "Bodovanje",
    body: "Asistent unosi bodove u tabelu. Automatski zbir, prag za prolaz i vizualni prikaz napretka svakog studenta.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <path d="M3 9h18M3 15h18M9 3v18M15 3v18" strokeWidth="1.3" />
      </svg>
    ),
  },
  {
    num: "06",
    accent: "#1D9E75",
    title: "Analitika & Export",
    body: "Kompletni izveštaji o prisustvu i bodovima dostupni su odmah. Izvoz u PDF ili CSV jednim klikom.",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
        <path d="M3 3v18h18" /><path d="M7 16l4-5 4 3 5-6" />
      </svg>
    ),
  },
];

export function WorkflowSection() {
  return (
    <section style={{ background: "var(--color-ink-100)" }} className="pb-20 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <div className="text-center mb-14">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#BA7517", background: "rgba(186,117,23,0.1)", border: "1px solid rgba(186,117,23,0.25)" }}
          >
            WORKFLOW
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            Od registracije do izvoza<br />bez komplikacija.
          </h2>
          <p className="text-sm mt-3 max-w-md mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Ceo akademski ciklus pokriven je u šest jasnih koraka — setup traje manje od minute.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {STEPS.map((step) => (
            <div
              key={step.num}
              className="group p-6 cursor-default transition-all duration-300 hover:-translate-y-1.5"
              style={{
                background: "var(--color-ink-200)",
                border: "1px solid var(--color-border)",
                transitionProperty: "transform, border-color, box-shadow",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = `${step.accent}50`;
                el.style.boxShadow = `0 20px 40px -12px ${step.accent}15`;
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "";
                el.style.boxShadow = "";
              }}
            >
              <div
                className="w-10 h-10 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
                style={{ background: `${step.accent}20`, color: step.accent }}
              >
                {step.icon}
              </div>
              <span className="text-[10px] font-bold tracking-wider block mb-1.5 opacity-80" style={{ color: step.accent }}>
                KORAK {step.num}
              </span>
              <h3 className="text-base font-bold mb-2 tracking-tight" style={{ color: "var(--color-txt-1)" }}>
                {step.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                {step.body}
              </p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
