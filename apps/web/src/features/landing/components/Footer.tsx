import { useState } from "react";
import { Link } from "react-router-dom";
import { LogoMark } from "../../../shared/components/icons";

/* ─── Legal dialog ───────────────────────────────────────── */
function LegalDialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-200 flex items-center justify-center p-4"
      style={{ background: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={onClose}
    >
      <div className="w-full max-w-2xl max-h-[80vh] flex flex-col overflow-hidden"
        style={{ background: "var(--color-ink-200)", border: "1px solid var(--color-border)", animation: "fadeUp 0.2s ease both" }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 shrink-0" style={{ borderBottom: "1px solid var(--color-border)" }}>
          <div>
            <div className="text-[10px] font-mono font-bold tracking-widest mb-0.5" style={{ color: "var(--color-primary-300)" }}>TAPIZ LMS · LEGAL</div>
            <h2 className="font-display font-bold text-lg text-txt-1">{title}</h2>
          </div>
          <button onClick={onClose} className="p-2 transition-colors" style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer" }}
            onMouseEnter={(e) => (e.currentTarget.style.color = "var(--color-txt-1)")}
            onMouseLeave={(e) => (e.currentTarget.style.color = "var(--color-txt-4)")}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        {/* Content */}
        <div className="overflow-y-auto px-6 py-5 flex-1 text-sm leading-relaxed space-y-4" style={{ color: "var(--color-txt-3)" }}>
          {children}
        </div>
        <div className="px-6 py-4 shrink-0 flex justify-end" style={{ borderTop: "1px solid var(--color-border)" }}>
          <button onClick={onClose} className="btn-primary text-sm px-5 py-2">Razumem</button>
        </div>
      </div>
    </div>
  );
}

function PrivacyPolicy({ onClose }: { onClose: () => void }) {
  return (
    <LegalDialog title="Politika privatnosti" onClose={onClose}>
      <p className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>Poslednja izmena: 1. januara 2026.</p>
      <h3 className="font-bold text-txt-1">1. Koje podatke prikupljamo</h3>
      <p>Tapiz LMS prikuplja sledeće kategorije podataka: podatke o nalogu (ime, prezime, email adresa, broj indeksa, smer i godina upisa), podatke o korišćenju (evidencija prisustva, bodovi, sesije), i tehničke podatke (IP adresa, tip uređaja, vreme pristupa).</p>
      <h3 className="font-bold text-txt-1">2. Kako koristimo podatke</h3>
      <p>Podatke koristimo isključivo za pružanje usluge evidencije prisustva i bodova u okviru vaše obrazovne institucije. Podaci se ne dele sa trećim stranama i ne koriste se u komercijalne svrhe.</p>
      <h3 className="font-bold text-txt-1">3. Bezbednost podataka</h3>
      <p>Sve lozinke se heširaju pre čuvanja. Komunikacija između vašeg uređaja i naših servera je šifrovana putem TLS 1.3 protokola. Pristup podacima je ograničen na ovlašćene korisnike prema ulozi (student, asistent, menadžer, administrator).</p>
      <h3 className="font-bold text-txt-1">4. Čuvanje i brisanje podataka</h3>
      <p>Vaši podaci se čuvaju na sigurnim serverima sa redovnim backup-om. Možete zatražiti brisanje naloga i svih povezanih podataka slanjem zahteva na podršku. Podaci se brišu u roku od 30 dana od zahteva.</p>
      <h3 className="font-bold text-txt-1">5. Kolačići</h3>
      <p>Tapiz koristi isključivo neophodne kolačiće za autentikaciju sesije. Ne koristimo analitičke ni marketinške kolačiće trećih strana.</p>
      <h3 className="font-bold text-txt-1">6. Vaša prava</h3>
      <p>Imate pravo na pristup, ispravku i brisanje vaših podataka. Za sve zahteve kontaktirajte nas putem platforme ili na email podrške vaše institucije.</p>
      <h3 className="font-bold text-txt-1">7. Izmene politike</h3>
      <p>O svim izmenama ove politike bićete obavešteni putem platforme najmanje 14 dana pre stupanja na snagu.</p>
    </LegalDialog>
  );
}

function TermsOfService({ onClose }: { onClose: () => void }) {
  return (
    <LegalDialog title="Uslovi korišćenja" onClose={onClose}>
      <p className="text-xs font-mono" style={{ color: "var(--color-txt-4)" }}>Poslednja izmena: 1. januara 2026.</p>
      <h3 className="font-bold text-txt-1">1. Prihvatanje uslova</h3>
      <p>Korišćenjem Tapiz LMS platforme prihvatate ove uslove korišćenja. Ako ne prihvatate uslove, molimo vas da prestanete sa korišćenjem platforme.</p>
      <h3 className="font-bold text-txt-1">2. Upotreba naloga</h3>
      <p>Svaki korisnik odgovoran je za bezbednost sopstvenog naloga. Zabranjeno je deljenje pristupnih podataka, lažiranje prisustva, ili bilo kakva zloupotreba QR sistema evidencije. Kršenje ovih pravila može rezultirati trajnim blokiranjem naloga.</p>
      <h3 className="font-bold text-txt-1">3. Akademski integritet</h3>
      <p>Tapiz LMS je alat namenjen isključivo legitimnoj evidenciji prisustva i bodova. Svaki pokušaj manipulacije podacima, lažiranja prisustva ili neovlašćenog pristupa tuđim podacima je strogo zabranjen i može biti prijavljen instituciji.</p>
      <h3 className="font-bold text-txt-1">4. Dostupnost usluge</h3>
      <p>Tapiz LMS pruža uslugu po principu "kakva jeste" tokom beta faze. Trudimo se da platforma bude dostupna 24/7, ali ne garantujemo 100% uptime. Planirani održavanja se najavljuju unapred.</p>
      <h3 className="font-bold text-txt-1">5. Intelektualna svojina</h3>
      <p>Sav softver, dizajn i sadržaj Tapiz LMS platforme je vlasništvo Tapiz Labs. Podaci koje unosite (prisustvo, bodovi) ostaju vlasništvo vaše institucije.</p>
      <h3 className="font-bold text-txt-1">6. Ograničenje odgovornosti</h3>
      <p>Tapiz Labs nije odgovoran za gubitak podataka usled korisničke greške, niti za odluke donete na osnovu podataka iz platforme. Preporučujemo redovan export podataka kao backup.</p>
      <h3 className="font-bold text-txt-1">7. Izmene uslova</h3>
      <p>Zadržavamo pravo izmene ovih uslova. O svim promenama korisnici će biti obavešteni putem platforme 14 dana pre stupanja na snagu.</p>
    </LegalDialog>
  );
}

/* ─── Footer ─────────────────────────────────────────────── */
const NAV = [
  {
    heading: "Proizvod",
    links: [
      { label: "Funkcionalnosti", href: "#features" },
      { label: "Planovi", href: "#pricing" },
      { label: "FAQ", href: "#faq" },
    ],
  },
  {
    heading: "Pristup",
    links: [
      { label: "Prijava", to: "/login" },
      { label: "Registracija", to: "/register" },
      { label: "Zaboravljena lozinka", to: "/forgot-password" },
    ],
  },
  {
    heading: "Sistem",
    links: [
      { label: "Status sistema", to: "/status" },
      { label: "Changelog", to: "/changelog" },
    ],
  },
];

export function Footer() {
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTerms, setShowTerms] = useState(false);

  return (
    <>
      {showPrivacy && <PrivacyPolicy onClose={() => setShowPrivacy(false)} />}
      {showTerms && <TermsOfService onClose={() => setShowTerms(false)} />}

      <footer style={{ background: "var(--color-ink-200)", borderTop: "1px solid var(--color-border)" }}>
        <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-[1fr_auto] gap-10">

          {/* Brand */}
          <div className="max-w-xs">
            <div className="flex items-center gap-2.5 mb-4">
              <LogoMark size={28} className="bg-primary-900 text-white" />
              <span className="font-display font-bold text-base tracking-tight" style={{ color: "var(--color-txt-1)" }}>Tapiz LMS</span>
            </div>
            <p className="text-xs leading-relaxed" style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
              Digitalna evidencija prisustva i bodova za obrazovne institucije. Brzo, precizno, bezbedno.
            </p>
            <div className="flex items-center gap-2 mt-5">
              <span className="w-1.5 h-1.5 rounded-full bg-good animate-pulse" />
              <Link to="/status" className="text-[10px] font-mono tracking-widest transition-colors hover:text-primary-300" style={{ color: "var(--color-txt-4)" }}>
                STATUS · OPERATIONAL
              </Link>
            </div>
          </div>

          {/* Nav cols */}
          <div className="grid grid-cols-3 gap-10">
            {NAV.map((col) => (
              <div key={col.heading}>
                <div className="text-[10px] font-bold tracking-widest uppercase mb-4" style={{ color: "var(--color-txt-4)", fontFamily: "var(--font-mono)" }}>
                  {col.heading}
                </div>
                <ul className="flex flex-col gap-2.5">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      {"to" in link ? (
                        <Link to={link.to!} className="text-sm transition-colors duration-150 hover:text-primary-300" style={{ color: "var(--color-txt-3)" }}>
                          {link.label}
                        </Link>
                      ) : (
                        <a href={link.href} className="text-sm transition-colors duration-150 hover:text-primary-300" style={{ color: "var(--color-txt-3)" }}>
                          {link.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div style={{ borderTop: "1px solid var(--color-border)" }}>
          <div className="max-w-6xl mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
            <span className="text-[10px] font-mono tracking-widest" style={{ color: "var(--color-txt-4)" }}>
              © {new Date().getFullYear()} TAPIZ LABS · SVA PRAVA ZADRŽANA
            </span>
            <div className="flex items-center gap-5">
              <button onClick={() => setShowPrivacy(true)}
                className="text-[11px] transition-colors hover:text-primary-300"
                style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer" }}>
                Politika privatnosti
              </button>
              <button onClick={() => setShowTerms(true)}
                className="text-[11px] transition-colors hover:text-primary-300"
                style={{ color: "var(--color-txt-4)", background: "none", border: "none", cursor: "pointer" }}>
                Uslovi korišćenja
              </button>
              <span className="text-[10px] font-mono" style={{ color: "var(--color-txt-4)" }}>ENCRYPTED · TLS 1.3</span>
            </div>
          </div>
        </div>
      </footer>
    </>
  );
}
