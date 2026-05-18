import { useState } from "react";

const ITEMS = [
  {
    q: "Da li je Tapiz besplatan?",
    a: "Tapiz je trenutno potpuno besplatan za sve korisnike tokom beta faze. Cilj nam je da platforma ostane dostupna svim obrazovnim institucijama bez skrivenih troškova.",
  },
  {
    q: "Kako funkcioniše QR skeniranje prisustva?",
    a: "Asistent pokrene sesiju i sistem generiše rolling QR kod koji se osvežava svakih 30 sekundi. Student otvori aplikaciju, usmeri kameru i prisustvo je evidentirano za manje od 2 sekunde. Svaki QR je jedinstven i ne može se zloupotrebiti.",
  },
  {
    q: "Mogu li studenti lažirati prisustvo?",
    a: "Ne. QR kod se menja svakih 30 sekundi, vezan je za konkretan termin i može se koristiti samo jednom po studentu. Asistent može i ručno poništiti kod u bilo kom trenutku.",
  },
  {
    q: "Gde se čuvaju podaci?",
    a: "Svi podaci se čuvaju na sigurnim serverima sa redovnim backup-om. Podaci su dostupni isključivo ovlašćenim korisnicima i ne dele se sa trećim stranama.",
  },
  {
    q: "Da li Tapiz radi na mobilnim uređajima?",
    a: "Da. Tapiz je optimizovan za sve ekrane — desktop, tablet i mobilni telefon. Studenti mogu skenirati QR direktno iz mobilnog pretraživača, bez instalacije aplikacije.",
  },
  {
    q: "Kako se uvode studenti u sistem?",
    a: "Student se registruje na /register stranici koristeći broj indeksa, smer i godinu upisa. Asistent može i ručno kreirati nalog ili uvesti studente kroz upis na predmet.",
  },
  {
    q: "Mogu li eksportovati podatke?",
    a: "Da. Prisustva i bodovne tabele možete eksportovati u PDF i CSV format u bilo kom trenutku. Export je dostupan po predmetu, sesiji ili celom semestru.",
  },
];

export function FAQ() {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section id="faq" style={{ background: "var(--color-ink-100)" }} className="pb-16 px-4 sm:px-6">
      <div className="max-w-3xl mx-auto">

        <div className="text-center mb-12">
          <span
            className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#534AB7", background: "rgba(83,74,183,0.1)", border: "1px solid rgba(83,74,183,0.25)" }}
          >
            FAQ
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}
          >
            Često postavljana pitanja
          </h2>
          <p className="text-sm mt-3 max-w-sm mx-auto" style={{ color: "var(--color-txt-3)" }}>
            Sve što treba da znate pre nego što počnete.
          </p>
        </div>

        <div className="space-y-2">
          {ITEMS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div
                key={i}
                className="beam-card relative overflow-hidden"
                style={{
                  background: isOpen ? "var(--color-ink-300)" : "var(--color-ink-200)",
                  border: `1px solid ${isOpen ? "rgba(83,74,183,0.35)" : "var(--color-border)"}`,
                  transition: "background 0.2s, border-color 0.2s",
                }}
              >
                <button
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left"
                  onClick={() => setOpen(isOpen ? null : i)}
                >
                  <span
                    className="text-sm font-semibold leading-snug"
                    style={{ color: isOpen ? "#534AB7" : "var(--color-txt-1)", transition: "color 0.2s" }}
                  >
                    {item.q}
                  </span>
                  <span
                    className="shrink-0 flex items-center justify-center w-6 h-6 transition-transform duration-300"
                    style={{
                      transform: isOpen ? "rotate(45deg)" : "rotate(0deg)",
                      color: isOpen ? "#534AB7" : "var(--color-txt-4)",
                    }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="12" y1="5" x2="12" y2="19" />
                      <line x1="5" y1="12" x2="19" y2="12" />
                    </svg>
                  </span>
                </button>

                <div
                  style={{
                    maxHeight: isOpen ? "300px" : "0px",
                    overflow: "hidden",
                    transition: "max-height 0.35s cubic-bezier(0.4,0,0.2,1)",
                  }}
                >
                  <p className="px-5 pb-4 text-sm leading-relaxed" style={{ color: "var(--color-txt-3)" }}>
                    {item.a}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
