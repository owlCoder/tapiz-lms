const TRUST_ITEMS = [
  {
    color: "#378ADD",
    text: "HTTPS svuda",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
  {
    color: "#1D9E75",
    text: "TOTP 2FA",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
  },
  {
    color: "#BA7517",
    text: "Auto-invalidacija sesija",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="23 4 23 10 17 10" />
        <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
      </svg>
    ),
  },
  {
    color: "#D4537E",
    text: "Nema deljenja podataka",
    icon: (
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
        <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
        <line x1="1" y1="1" x2="23" y2="23" />
      </svg>
    ),
  },
];

const PILLARS = [
  {
    accent: "#378ADD",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "2FA ZAŠTITA",
    title: "Dvofaktorska autentikacija",
    body: "Svaki nalog može aktivirati TOTP autentikaciju putem Google Authenticator-a ili Authy aplikacije. Recovery kodovi su uvek dostupni.",
  },
  {
    accent: "#1D9E75",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <circle cx="12" cy="16" r="1.5" fill="currentColor" />
      </svg>
    ),
    label: "ENKRIPCIJA",
    title: "Šifrovani podaci",
    body: "Sve lozinke su heširane. Komunikacija se odvija isključivo putem HTTPS protokola. Sesijski tokeni se automatski invalidiraju.",
  },
  {
    accent: "#BA7517",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "SESIJE",
    title: "Upravljanje sesijama",
    body: "Korisnici imaju uvid u sve aktivne sesije — uređaj, vreme prijave i istek tokena. Odjava sa svih uređaja dostupna je u jednom kliku.",
  },
  {
    accent: "#D4537E",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "PRIVATNOST",
    title: "Vaši podaci, vaša kontrola",
    body: "Podaci studenata nisu dostupni trećim stranama. Asistenti vide samo studente sa svojih predmeta. Uloge i dozvole su striktno odvojene.",
  },
  {
    accent: "#534AB7",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "ROLLING QR",
    title: "QR koji se ne može zloupotrebiti",
    body: "QR kod se osvežava svakih 30 sekundi i vezan je za konkretan termin i studenta. Ponovnu upotrebu ili preuzimanje tuđeg koda sistem automatski odbija.",
  },
  {
    accent: "#378ADD",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <path d="M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    ),
    label: "AUDIT LOG",
    title: "Transparentnost akcija",
    body: "Svaki ručni unos i brisanje prisustva se beleži. Asistenti uvek znaju ko je i kada napravio izmenu, što garantuje integritet podataka.",
  },
];

export function SecuritySection() {
  return (
    <section id="security" style={{ background: "var(--color-ink-100)" }} className="pb-16 px-4 sm:px-6">
      <div className="max-w-6xl mx-auto">

        <div className="text-center mb-14">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#1D9E75", background: "rgba(29,158,117,0.1)", border: "1px solid rgba(29,158,117,0.25)" }}
          >
            BEZBEDNOST
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            Sigurnost na prvom mestu.
          </h2>
          <p className="text-sm mt-3 max-w-md mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Tapiz je dizajniran sa bezbednošću u osnovi — od autentikacije do zaštite podataka studenata.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PILLARS.map((p, i) => (
            <div
              key={i}
              className="group p-6 cursor-default transition-all duration-300 hover:-translate-y-1.5"
              style={{
                background: "var(--color-ink-200)",
                border: "1px solid var(--color-border)",
                transitionProperty: "transform, border-color, box-shadow",
              }}
              onMouseEnter={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = `${p.accent}50`;
                el.style.boxShadow = `0 20px 40px -12px ${p.accent}15`;
              }}
              onMouseLeave={(e) => {
                const el = e.currentTarget as HTMLDivElement;
                el.style.borderColor = "";
                el.style.boxShadow = "";
              }}
            >
              <div
                className="w-10 h-10 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
                style={{ background: `${p.accent}20`, color: p.accent }}
              >
                {p.icon}
              </div>
              <span className="text-[10px] font-bold tracking-wider block mb-1.5 opacity-80" style={{ color: p.accent }}>
                {p.label}
              </span>
              <h3 className="text-base font-bold mb-2 tracking-tight" style={{ color: "var(--color-txt-1)" }}>
                {p.title}
              </h3>
              <p className="text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                {p.body}
              </p>
            </div>
          ))}
          {/* Placeholder za simetričan grid (7 kartica → 1 prazna) */}
          <div
            className="p-6 flex items-center justify-center"
            style={{ background: "var(--color-ink-200)", border: "1px dashed var(--color-border)" }}
          >
            <span className="text-[11px] tracking-widest font-mono" style={{ color: "var(--color-txt-4)" }}>
              VIŠE USKORO
            </span>
          </div>
        </div>

        {/* Trust bar */}
        <div
          className="mt-10 px-6 py-4 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10"
          style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}
        >
          {TRUST_ITEMS.map((item) => (
            <div key={item.text} className="flex items-center gap-2">
              <span style={{ color: item.color }}>{item.icon}</span>
              <span className="text-xs font-semibold tracking-wide" style={{ color: "var(--color-txt-3)" }}>
                {item.text}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
