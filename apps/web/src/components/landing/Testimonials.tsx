// Testimonials.tsx – social proof section

import { Star } from "./LandingIcons";

const REVIEWS = [
  { name: "Ana Savić",                 role: "Student, FTN NS",       text: "Pratim sve bodove iz vežbi bez ikakvih problema. Skeniranje QR-a traje 2 sekunde. Apsolutno preporučujem.", stars: 5 },
  { name: "Dr. Nemanja Petrović",      role: "Asistent, FTN NS",      text: "Napokon jedna platforma koja radi kako treba. Bodovne tabele su mi uštedale sate rada nedeljno.", stars: 5 },
  { name: "Milica Đorđević",           role: "Student, ETF Beograd",   text: "Intuitivno, brzo, pouzdano. Konačno vidim gde sam po prisustvu bez da pitam asistente.", stars: 5 },
  { name: "Prof. Aleksandar Ristić",   role: "Profesor, PMF Beograd",  text: "Analitika prisustva po predmetima je izvanredna. Vidim trendove koje nisam ni znao da tražim.", stars: 5 },
];

export function Testimonials() {
  return (
    <section className="bg-[#030810] py-20 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <span className="inline-block text-[11px] font-bold tracking-wider text-[#F5B042] mb-3 px-3 py-1 rounded-full bg-[rgba(245,176,66,0.1)] border border-[rgba(245,176,66,0.25)]">
            RECENZIJE
          </span>
          <h2
            className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black text-white tracking-tight leading-tight"
            style={{ fontFamily: "'DM Sans', sans-serif" }}
          >
            Šta kažu korisnici?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {REVIEWS.map((r, i) => (
            <div
              key={i}
              className="p-7 rounded-2xl bg-white/[0.03] border border-white/[0.08] transition-all duration-200 hover:border-white/15 hover:bg-white/[0.045]"
            >
              <div className="flex gap-1 mb-4 text-[#F5B042]">
                {Array.from({ length: r.stars }).map((_, si) => <Star key={si} />)}
              </div>
              <p className="text-[15px] text-white/70 leading-relaxed italic mb-5">
                &ldquo;{r.text}&rdquo;
              </p>
              <div>
                <div className="text-sm font-bold text-white">{r.name}</div>
                <div className="text-xs text-white/35 mt-0.5">{r.role}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
