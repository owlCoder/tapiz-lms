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
    <section style={{ background: "var(--color-ink-100)" }} className="pb-16 px-6">
      <div className="max-w-5xl mx-auto">
        {/* Header */}
        <div className="text-center mb-14">
          <span className="inline-block text-[11px] font-bold tracking-wider mb-3 px-3 py-1"
            style={{ color: "#BA7517", background: "rgba(245,176,66,0.1)", border: "1px solid rgba(245,176,66,0.25)" }}>
            RECENZIJE
          </span>
          <h2 className="text-[clamp(1.6rem,3.5vw,2.6rem)] font-black tracking-tight leading-tight"
            style={{ color: "var(--color-txt-1)" }}>
            Šta kažu korisnici?
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {REVIEWS.map((r, i) => (
            <div
              key={i}
              className="relative p-7 transition-all duration-200"
              style={{
                background: "var(--color-ink-200)",
                border: "1px solid var(--color-border)",
              }}
            >
              <div className="absolute top-0 left-0 bottom-0 w-0.5" style={{ background: "#BA751740" }} />
              <div className="flex gap-0.5 mb-4" style={{ color: "#BA7517" }}>
                {Array.from({ length: r.stars }).map((_, si) => <Star key={si} />)}
              </div>
              <p className="text-[14px] leading-relaxed mb-5"
                style={{ color: "var(--color-txt-2)" }}>
                &ldquo;{r.text}&rdquo;
              </p>
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 flex items-center justify-center text-xs font-black shrink-0"
                  style={{ background: "#BA751718", color: "#BA7517" }}>
                  {r.name.charAt(0)}
                </div>
                <div>
                  <div className="text-sm font-bold" style={{ color: "var(--color-txt-1)" }}>{r.name}</div>
                  <div className="text-[11px] mt-0.5" style={{ color: "var(--color-txt-3)" }}>{r.role}</div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
