// components/landing/CTA.tsx
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ArrowRight, Star } from "./LandingIcons";

const testimonials = [
  { name: "Ana Savić", role: "Student", text: "Pratim svoje bodove iz vežbi bez cimanja — apsolutno preporučujem." },
  { name: "Nemanja Petrović", role: "Asistent", text: "Napokon jedna platforma koja radi sve kako treba. QR skeniranje je spas." },
];

export function CTA() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative w-full py-24 px-6 bg-[#020810] overflow-hidden">
      {/* Background patterns */}
      <div className="absolute inset-0 pointer-events-none"
        style={{ background: "repeating-linear-gradient(45deg, rgba(55,138,221,0.03) 0px, rgba(55,138,221,0.03) 2px, transparent 2px, transparent 8px), repeating-linear-gradient(135deg, rgba(55,138,221,0.02) 0px, rgba(55,138,221,0.02) 1px, transparent 1px, transparent 6px)" }} />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3/4 h-3/4 pointer-events-none"
        style={{ background: "radial-gradient(ellipse, rgba(12,68,124,0.3) 0%, transparent 70%)" }} />

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center gap-12">
        <div>
          <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight bg-linear-to-r from-white via-white to-[#85B7EB] bg-clip-text text-transparent mb-5 leading-tight">
            Spremni za digitalnu<br />evidenciju?
          </h2>
          <p className="text-base text-white/60 max-w-md mx-auto mb-8 leading-relaxed">
            Pridružite se već stotinama korisnika koji su pojednostavili evidenciju prisustva i bodova.
          </p>
          {!isLoading && (
            isAuthenticated ? (
              <Link
                to={user?.role === "assistant" ? "/assistant" : "/dashboard"}
                className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-base font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
              >
                Prelazak na dashboard <ArrowRight />
              </Link>
            ) : (
              <div className="flex gap-3 justify-center flex-wrap">
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-8 py-3.5 rounded-xl text-base font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
                >
                  Kreirajte nalog <ArrowRight />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 px-7 py-3 rounded-xl text-base font-semibold text-white/70 bg-white/10 border border-white/20 hover:bg-white/20 hover:text-white transition-all duration-150"
                >
                  Imam nalog
                </Link>
              </div>
            )
          )}
        </div>

        {/* Social proof */}
        <div className="w-full border-t border-[rgba(55,138,221,0.2)] pt-10 flex flex-wrap justify-center gap-8 items-start">
          <div className="flex flex-col items-center gap-2">
            <div className="flex gap-1 text-[#F5B042]">
              {Array.from({ length: 5 }).map((_, i) => <Star key={i} />)}
            </div>
            <span className="text-sm text-white/50">
              <strong className="text-[#85B7EB]">4.9/5</strong> na osnovu 95+ recenzija
            </span>
          </div>
          <div className="flex gap-6 flex-wrap justify-center">
            {testimonials.map((t, i) => (
              <div key={i} className="max-w-xs text-left bg-white/[0.07] rounded-xl p-4 border border-white/15 backdrop-blur-sm hover:bg-white/10 hover:border-white/25 transition-all duration-200">
                <p className="text-sm text-white/70 italic m-0 mb-2 leading-relaxed">"{t.text}"</p>
                <div className="text-xs text-[#85B7EB] font-semibold">{t.name}</div>
                <div className="text-xs text-white/40">{t.role}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
