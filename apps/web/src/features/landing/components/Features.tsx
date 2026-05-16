// components/landing/Features.tsx
import type { ReactNode } from "react";

interface Feature {
  icon: ReactNode;
  label: string;
  title: string;
  body: string;
  accent: string;
}

const FEATURES: Feature[] = [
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
        <rect x="3" y="5" width="18" height="16" rx="2" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M3 10h18M8 3v4M16 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="7" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
        <rect x="11" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".6" />
        <rect x="15" y="13" width="3" height="2.5" rx=".5" fill="currentColor" opacity=".3" />
      </svg>
    ),
    label: "KALENDAR",
    title: "Pregled svih sesija",
    body: "Pregled svih predavanja i vežbi na jednom mestu. Asistenti planiraju, studenti uvek znaju kada je sledeća sesija.",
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
        <path d="M12 2L4 6v6c0 5.25 3.5 9.74 8 11 4.5-1.26 8-5.75 8-11V6L12 2Z" stroke="currentColor" strokeWidth="1.8" fill="none" />
        <path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
    label: "BEZBEDNOST",
    title: "2FA za sve korisnike",
    body: "Dvofaktorska autentikacija (TOTP) štiti svaki nalog. Vaši akademski podaci su u sigurnim rukama.",
    accent: "#378ADD",
  },
];

function FeatureCard({ f, i }: { f: Feature; i: number }) {
  return (
    <div
      className="group p-6 cursor-default transition-all duration-300 hover:-translate-y-1.5"
      style={{
        background: "var(--color-ink-200)",
        border: "1px solid var(--color-border)",
        animationDelay: `${i * 0.07}s`,
        transitionProperty: "transform, background-color, border-color, box-shadow",
      }}
      onMouseEnter={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderColor = `${f.accent}50`;
        el.style.boxShadow = `0 20px 40px -12px ${f.accent}15`;
      }}
      onMouseLeave={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        el.style.borderColor = "";
        el.style.boxShadow = "";
      }}
    >
      <div
        className="w-10 h-10 flex items-center justify-center mb-4 transition-transform duration-300 group-hover:scale-110"
        style={{ background: `${f.accent}20`, color: f.accent }}
      >
        {f.icon}
      </div>
      <span className="text-[10px] font-bold tracking-wider block mb-1.5 opacity-80" style={{ color: f.accent }}>
        {f.label}
      </span>
      <h3 className="text-lg font-bold mb-2 tracking-tight" style={{ color: "var(--color-txt-1)" }}>{f.title}</h3>
      <p className="text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>{f.body}</p>
    </div>
  );
}

export function Features() {
  return (
    <section id="features" style={{ background: "var(--color-ink-100)" }} className="pb-10 px-6 py-20">
      <div className="max-w-6xl mx-auto">
        {/* Section header */}
        <div className="text-center mb-14">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((f, i) => (
            <FeatureCard key={i} f={f} i={i} />
          ))}
        </div>
      </div>
    </section>
  );
}
