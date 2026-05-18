import { useState } from "react";
import type { ReactNode } from "react";
import React from "react";

interface Feature {
  icon: ReactNode;
  label: string;
  title: string;
  body: string;
  accent: string;
}

const TABS: { id: string; label: string; accent: string; icon: React.ReactNode; features: Feature[] }[] = [
  {
    id: "asistent",
    label: "Za asistente",
    accent: "#378ADD",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="3" y="3" width="7" height="7" rx="1.5" fill="none" />
        <rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <rect x="14" y="3" width="7" height="7" rx="1.5" fill="none" />
        <rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <rect x="3" y="14" width="7" height="7" rx="1.5" fill="none" />
        <rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" stroke="none" />
        <polyline points="14,16 16,18 20,13" />
      </svg>
    ),
    features: [
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <rect x="5.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" />
            <rect x="14" y="3" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <rect x="16.5" y="5.5" width="2" height="2" rx=".4" fill="currentColor" />
            <rect x="3" y="14" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <rect x="5.5" y="16.5" width="2" height="2" rx=".4" fill="currentColor" />
            <polyline points="14,16 16,18 20,13" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "QR PRISUSTVO",
        title: "Skeniranje za 2 sekunde",
        body: "Jedinstveni QR kod koji se osvežava svakih 30 sekundi. Studenti skeniraju, evidencija je gotova. Bez papira, bez greške.",
        accent: "#378ADD",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M3 9h18M3 14h18M9 9v9M15 9v9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        ),
        label: "BODOVNE TABELE",
        title: "Direktan unos, auto-scoring",
        body: "Unosite bodove direktno u tabelu. Automatski zbir, prag za prolaz, export u CSV. Sve sačuvano u cloud okruženju.",
        accent: "#BA7517",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M3 3v18h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M7 16l4-5 4 3 5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "ANALITIKA",
        title: "Trendovi u realnom vremenu",
        body: "Vizuelizacija prisustva, poređenje predmeta i individualni napredak studenata — sve na jednom dashboard-u.",
        accent: "#1D9E75",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="7" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
            <rect x="11" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
            <rect x="15" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".3" />
          </svg>
        ),
        label: "KALENDAR",
        title: "Pregled svih sesija",
        body: "Pregled svih predavanja i vežbi na jednom mestu. Planirajte termine, studenti uvek znaju kada je sledeća sesija.",
        accent: "#534AB7",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="9" cy="8" r="3" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M1 21v-1.5C1 17.02 4.69 15 9 15M16.5 12.5l1.5 1.5 3-3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="19" cy="17" r="4" stroke="currentColor" strokeWidth="1.5" fill="none" />
          </svg>
        ),
        label: "STUDENTI",
        title: "Potpuna evidencija",
        body: "Napredna pretraga, filteri po predmetu ili grupi, prikaz napretka svakog studenta kroz semestar.",
        accent: "#D4537E",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "EXPORT",
        title: "CSV i PDF jednim klikom",
        body: "Kompletni izveštaji o prisustvu i bodovima. Direktan izvoz u Excel, Google Sheets ili PDF za arhiviranje.",
        accent: "#1D9E75",
      },
    ],
  },
  {
    id: "student",
    label: "Za studente",
    accent: "#1D9E75",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <rect x="5" y="2" width="14" height="20" rx="3" />
        <circle cx="12" cy="17" r="1.2" fill="currentColor" stroke="none" />
        <path d="M9 7h6M9 10h4" />
      </svg>
    ),
    features: [
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="5" y="2" width="14" height="20" rx="3" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <circle cx="12" cy="17" r="1.2" fill="currentColor" />
            <path d="M9 7h6M9 10h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          </svg>
        ),
        label: "QR SKENIRANJE",
        title: "Prisustvo za 2 sekunde",
        body: "Otvorite Tapiz, uperite kameru u QR kod i gotovo. Prisustvo je potvrđeno i vidljivo odmah — bez prijave na portale.",
        accent: "#378ADD",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M3 3v18h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M7 16l4-5 4 3 5-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "NAPREDAK",
        title: "Lični rezultati uživo",
        body: "Vidite bodove i prisustvo po svakom predmetu čim asistent ih unese. Bez čekanja, bez zastarelih podataka.",
        accent: "#1D9E75",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="3" width="18" height="18" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M3 9h18M3 14h18M9 9v9M15 9v9" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
          </svg>
        ),
        label: "BODOVNE TABELE",
        title: "Sve ocene na jednom mestu",
        body: "Bodovne tabele po predmetima, zbir bodova i prag za prolaz — uvek ažurni, dostupni s bilo kog uređaja.",
        accent: "#BA7517",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="7" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
            <rect x="11" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
          </svg>
        ),
        label: "KALENDAR",
        title: "Raspored sesija i rokova",
        body: "Sve nadolazeće sesije, ispitni rokovi i termini konzultacija na jednom mestu. Nema iznenađenja.",
        accent: "#534AB7",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 0 1-3.46 0" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "NOTIFIKACIJE",
        title: "Obaveštenja o terminima",
        body: "Automatska upozorenja o novim sesijama, unetim bodovima i promenama u rasporedu — direktno na vaš uređaj.",
        accent: "#D4537E",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "PRIVATNOST",
        title: "Vaši podaci, vaša kontrola",
        body: "Vidite samo sopstvene rezultate. Drugi studenti ne vide vaše bodove ni prisustvo. Podaci nisu deljeni sa trećim stranama.",
        accent: "#378ADD",
      },
    ],
  },
  {
    id: "bezbednost",
    label: "Bezbednost",
    accent: "#534AB7",
    icon: (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" />
        <path d="M9 12l2 2 4-4" />
      </svg>
    ),
    features: [
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "2FA ZAŠTITA",
        title: "Dvofaktorska autentikacija",
        body: "TOTP autentikacija putem Google Authenticator-a ili Authy-a. Recovery kodovi uvek dostupni kao rezervna opcija.",
        accent: "#378ADD",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <rect x="3" y="11" width="18" height="11" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="16" r="1.5" fill="currentColor" />
          </svg>
        ),
        label: "ENKRIPCIJA",
        title: "Šifrovani podaci",
        body: "Sve lozinke su heširane. Komunikacija isključivo HTTPS. Sesijski tokeni se automatski invalidiraju nakon isteka.",
        accent: "#1D9E75",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "ROLLING QR",
        title: "QR koji se ne može zloupotrebiti",
        body: "QR kod osvežava se svakih 30 sekundi. Vezan je za konkretan termin i studenta — kopiranje i deljenje koda ne funkcioniše.",
        accent: "#534AB7",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M12 7v5l3 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "SESIJE",
        title: "Upravljanje sesijama",
        body: "Uvid u sve aktivne sesije — uređaj, vreme prijave i istek tokena. Odjava sa svih uređaja dostupna u jednom kliku.",
        accent: "#BA7517",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        ),
        label: "PRIVATNOST",
        title: "Uloge i dozvole",
        body: "Asistenti vide samo studente sa svojih predmeta. Striktno razdvajanje uloga — student, asistent, menadžer, admin.",
        accent: "#D4537E",
      },
      {
        icon: (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" stroke="currentColor" strokeWidth="1.8" fill="none" />
            <polyline points="14 2 14 8 20 8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            <path d="M9 13h6M9 17h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        ),
        label: "AUDIT LOG",
        title: "Transparentnost akcija",
        body: "Svaki ručni unos i brisanje prisustva se beleži. Ko je, kada i šta promenio — uvek vidljivo, integritet zagarantovan.",
        accent: "#378ADD",
      },
    ],
  },
];

function FeatureCard({ f, i }: { f: Feature; i: number }) {
  return (
    <div
      className="beam-card group relative overflow-hidden p-6 cursor-default transition-all duration-300 hover:-translate-y-1.5"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        animationDelay: `${i * 0.05}s`,
        transitionProperty: "transform, border-color, box-shadow",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderColor = `${f.accent}50`;
        el.style.boxShadow = `0 20px 40px -12px ${f.accent}18`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderColor = "";
        el.style.boxShadow = "";
      }}
    >
      {/* Top accent line */}
      <div className="absolute top-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        style={{ background: `linear-gradient(90deg, transparent, ${f.accent}, transparent)` }} />
      <div
        className="w-10 h-10 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
        style={{ background: `${f.accent}20`, color: f.accent }}
      >
        {f.icon}
      </div>
      <span className="text-[10px] font-bold tracking-wider block mb-1.5 opacity-80" style={{ color: f.accent }}>
        {f.label}
      </span>
      <h3 className="text-base font-bold mb-2 tracking-tight" style={{ color: "var(--color-txt-1)" }}>{f.title}</h3>
      <p className="text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>{f.body}</p>
    </div>
  );
}

export function Features() {
  const [active, setActive] = useState(0);
  const tab = TABS[active];

  return (
    <section id="features" style={{ background: "var(--color-ink-100)" }} className="py-20 px-6">
      <div className="max-w-6xl mx-auto">

        {/* Section header */}
        <div className="text-center mb-10">
          <span className="inline-block text-xs font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#378ADD", background: "rgba(55,138,221,0.1)", border: "1px solid rgba(55,138,221,0.2)" }}>
            FUNKCIONALNOSTI
          </span>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4 leading-tight"
            style={{ color: "var(--color-txt-1)" }}>
            Sve što vam treba,<br />na jednom mestu.
          </h2>
          <p className="text-base max-w-lg mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Tapiz pokriva sve — od evidencije prisustva do detaljnog praćenja napretka svakog studenta.
          </p>
        </div>

        {/* Tabs */}
        <div className="flex justify-center mb-8">
          <div className="flex" style={{ border: "1px solid var(--color-border)", background: "var(--color-ink-200)" }}>
            {TABS.map((t, i) => (
              <button
                key={t.id}
                onClick={() => setActive(i)}
                className="relative inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold transition-all duration-200"
                style={{
                  background: active === i ? t.accent : "transparent",
                  color: active === i ? "#fff" : "var(--color-txt-3)",
                  borderRight: i < TABS.length - 1 ? "1px solid var(--color-border)" : "none",
                  fontFamily: "var(--font-display)",
                }}
              >
                {t.icon}
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Cards grid */}
        <div
          key={active}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
          style={{ animation: "fadeUp 0.25s ease both" }}
        >
          {tab.features.map((f, i) => (
            <FeatureCard key={i} f={f} i={i} />
          ))}
        </div>

      </div>
    </section>
  );
}
