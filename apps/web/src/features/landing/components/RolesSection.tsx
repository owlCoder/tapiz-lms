// components/landing/RolesSection.tsx
import { Link } from "react-router-dom";
import { ArrowRight, Check } from "./LandingIcons";

const assistantFeatures = [
  "Generišite QR kod za svaku sesiju",
  "Pratite prisustvo u realnom vremenu",
  "Vodite bodovne tabele po predmetu",
  "Analizirajte trendove napretka",
  "Upravljajte studentima i grupama",
];

const studentFeatures = [
  "Skeniranje QR koda za prisustvo",
  "Pregled evidencije po predmetu",
  "Bodovne tabele i lični rezultati",
  "Kalendar sesija i rokova",
  "Notifikacije o terminima",
];

export function RolesSection() {
  return (
    <section id="roles" style={{ background: "var(--color-ink-100)" }} className="pb-16 px-6">
      {/* Section header */}
      <div className="text-center mb-14 max-w-6xl mx-auto">
        <span className="inline-block text-xs font-bold tracking-wider mb-3 px-3 py-1"
          style={{ color: "var(--color-primary-300)", background: "color-mix(in srgb, var(--color-primary-300) 10%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 25%, transparent)" }}>
          ZA KOGA JE TAPIZ
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight mb-4 leading-tight"
          style={{ color: "var(--color-txt-1)" }}>
          Student, asistent,<br />ili profesor?
        </h2>
        <p className="text-base max-w-lg mx-auto" style={{ color: "var(--color-txt-3)" }}>
          Tapiz pokriva sve što je potrebno, bez obzira jeste li student ili deo nastavnog osoblja.
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Assistant card */}
        <div className="relative p-8 overflow-hidden"
          style={{
            background: "color-mix(in srgb, var(--color-primary-300) 6%, var(--color-ink-200))",
            border: "1px solid color-mix(in srgb, var(--color-primary-300) 25%, transparent)",
          }}>
          <div className="absolute -top-16 -right-16 w-48 h-48 pointer-events-none"
            style={{ background: "radial-gradient(circle, color-mix(in srgb, var(--color-primary-300) 12%, transparent) 0%, transparent 70%)" }} />

          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-5 text-[11px] font-bold tracking-wide"
            style={{ color: "var(--color-primary-300)", background: "color-mix(in srgb, var(--color-primary-300) 12%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 30%, transparent)" }}>
            ZA ASISTENTE
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-3 leading-tight"
            style={{ color: "var(--color-txt-1)" }}>
            Upravljajte predmetima<br />bez frke.
          </h3>
          <p className="text-sm leading-relaxed mb-6" style={{ color: "var(--color-txt-3)" }}>
            QR evidencija, bodovne tabele i analitika — sve na jednom mestu.
          </p>
          <ul className="list-none p-0 m-0 mb-8 flex flex-col gap-2.5">
            {assistantFeatures.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm" style={{ color: "var(--color-txt-2)" }}>
                <span className="w-4.5 h-4.5 flex items-center justify-center shrink-0"
                  style={{ background: "color-mix(in srgb, var(--color-primary-300) 15%, transparent)", color: "var(--color-primary-300)", borderRadius: "50%" }}>
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold transition-colors duration-150"
            style={{ color: "var(--color-primary-300)" }}
          >
            Registrujte se kao asistent <ArrowRight size={13} />
          </Link>
        </div>

        {/* Student card */}
        <div className="p-8 relative overflow-hidden"
          style={{
            background: "var(--color-ink-200)",
            border: "1px solid var(--color-border-hi)",
          }}>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-5 text-[11px] font-bold tracking-wide"
            style={{ color: "var(--color-txt-2)", background: "var(--color-ink-300)", border: "1px solid var(--color-border-hi)" }}>
            ZA STUDENTE
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight mb-3 leading-tight"
            style={{ color: "var(--color-txt-1)" }}>
            Pratite sopstveni<br />napredak.
          </h3>
          <p className="text-sm leading-relaxed mb-6" style={{ color: "var(--color-txt-3)" }}>
            Sve evidencije i rezultati — uvek dostupni, uvek tačni.
          </p>
          <ul className="list-none p-0 m-0 mb-8 flex flex-col gap-2.5">
            {studentFeatures.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm" style={{ color: "var(--color-txt-2)" }}>
                <span className="w-4.5 h-4.5 flex items-center justify-center shrink-0"
                  style={{ background: "var(--color-ink-400)", color: "var(--color-txt-3)", borderRadius: "50%" }}>
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold transition-colors duration-150"
            style={{ color: "var(--color-txt-3)" }}
          >
            Registrujte se kao student <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
