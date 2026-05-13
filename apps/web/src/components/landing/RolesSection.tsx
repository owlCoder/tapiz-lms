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
    <section id="roles" className="bg-[#020810] pb-16 px-6">
      {/* Section header */}
      <div className="text-center mb-14 max-w-6xl mx-auto">
        <span className="inline-block text-xs font-bold tracking-wider text-[#378ADD] mb-3 px-3 py-1 rounded-full bg-[rgba(55,138,221,0.1)] border border-[rgba(55,138,221,0.2)]">
          ZA KOGA JE TAPIZ
        </span>
        <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-white mb-4 leading-tight">
          Student, asistent,<br />ili profesor?
        </h2>
        <p className="text-base text-white/50 max-w-lg mx-auto">
          Tapiz pokriva sve što je potrebno, bez obzira jeste li student ili deo nastavnog osoblja.
        </p>
      </div>

      <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Assistant card */}
        <div className="relative rounded-2xl bg-linear-to-br from-[rgba(12,68,124,0.4)] to-[rgba(4,11,22,0.8)] border border-[rgba(55,138,221,0.3)] p-8 overflow-hidden group hover:border-[rgba(55,138,221,0.5)] hover:shadow-xl hover:shadow-[rgba(55,138,221,0.1)] transition-all duration-300">
          {/* Decorative orb */}
          <div className="absolute -top-16 -right-16 w-48 h-48 rounded-full pointer-events-none"
            style={{ background: "radial-gradient(circle, rgba(55,138,221,0.15) 0%, transparent 70%)" }} />

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-5 bg-[rgba(55,138,221,0.2)] border border-[rgba(55,138,221,0.4)] text-[11px] font-bold tracking-wide text-[#85B7EB]">
            ZA ASISTENTE
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            Upravljajte predmetima<br />bez frke.
          </h3>
          <p className="text-sm text-white/50 leading-relaxed mb-6">
            QR evidencija, bodovne tabele i analitika — sve na jednom mestu.
          </p>
          <ul className="list-none p-0 m-0 mb-8 flex flex-col gap-2.5">
            {assistantFeatures.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/60">
                <span className="w-4.5 h-4.5 rounded-full flex items-center justify-center bg-[rgba(55,138,221,0.25)] text-[#85B7EB] shrink-0">
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#85B7EB] hover:text-white transition-colors duration-150"
          >
            Registrujte se kao asistent <ArrowRight size={13} />
          </Link>
        </div>

        {/* Student card */}
        <div className="rounded-2xl bg-white/3 border border-white/10 p-8 relative overflow-hidden group hover:border-white/20 hover:bg-white/5 transition-all duration-300">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-5 bg-white/10 border border-white/20 text-[11px] font-bold tracking-wide text-white/60">
            ZA STUDENTE
          </div>
          <h3 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white mb-3 leading-tight">
            Pratite sopstveni<br />napredak.
          </h3>
          <p className="text-sm text-white/50 leading-relaxed mb-6">
            Sve evidencije i rezultati — uvek dostupni, uvek tačni.
          </p>
          <ul className="list-none p-0 m-0 mb-8 flex flex-col gap-2.5">
            {studentFeatures.map((item, i) => (
              <li key={i} className="flex items-center gap-2 text-sm text-white/50">
                <span className="w-4.5 h-4.5 rounded-full flex items-center justify-center bg-white/10 text-white/40 shrink-0">
                  <Check size={12} />
                </span>
                {item}
              </li>
            ))}
          </ul>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-white/50 hover:text-white transition-colors duration-150"
          >
            Registrujte se kao student <ArrowRight size={13} />
          </Link>
        </div>
      </div>
    </section>
  );
}
