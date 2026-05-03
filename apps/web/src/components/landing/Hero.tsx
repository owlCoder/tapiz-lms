// components/landing/Hero.tsx
import { Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { ArrowRight, AppleIcon, GooglePlayIcon } from "./LandingIcons";
import { DashboardMockup } from "./DashboardMockup";

const NOISE = `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

function AppStoreButton({ store }: { store: "apple" | "google" }) {
  const isApple = store === "apple";

  return (
    <a
      href={isApple ? "#" : "#"}
      aria-label={isApple ? "Download on App Store" : "Get on Google Play"}
      className="group inline-flex items-center gap-3 px-4 py-2.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 hover:border-white/25 backdrop-blur-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-black/30"
    >
      <span className="text-white/70 group-hover:text-white transition-colors duration-150">
        {isApple ? <AppleIcon /> : <GooglePlayIcon />}
      </span>
      <div className="text-left">
        <div className="text-[9px] text-white/40 leading-none mb-0.5">
          {isApple ? "Download on the" : "Get it on"}
        </div>
        <div className="text-[13px] font-semibold text-white/80 group-hover:text-white leading-none transition-colors duration-150">
          {isApple ? "App Store" : "Google Play"}
        </div>
      </div>
    </a>
  );
}

export function Hero() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative min-h-screen flex items-center overflow-hidden pt-28 pb-16 px-6 md:px-8">
      {/* Background layers */}
      <div className="absolute inset-0 bg-linear-to-br from-[#050f24] via-[#020810] to-[#020810] pointer-events-none" />
      <div className="absolute top-[20%] left-[-5%] w-125 h-125 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(12,68,124,0.4) 0%, transparent 70%)", animation: "float 14s ease-in-out infinite" }} />
      <div className="absolute top-[10%] right-[5%] w-140 h-140 rounded-full pointer-events-none"
        style={{ background: "radial-gradient(circle, rgba(55,138,221,0.1) 0%, transparent 65%)", animation: "floatReverse 10s ease-in-out infinite" }} />
      <div className="absolute inset-0 pointer-events-none"
        style={{ backgroundImage: "linear-gradient(rgba(55,138,221,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(55,138,221,0.03) 1px, transparent 1px)", backgroundSize: "64px 64px", WebkitMaskImage: "radial-gradient(ellipse 80% 100% at 20% 50%, black 30%, transparent 100%)" }} />
      <div className="absolute inset-0 opacity-[0.03] pointer-events-none" style={{ backgroundImage: NOISE }} />

      <div className="relative z-10 w-full max-w-6xl mx-auto grid gap-8 md:gap-12 grid-cols-1 md:grid-cols-2 md:items-center">
        {/* Left: Text + CTAs */}
        <div className="flex flex-col items-center md:items-start text-center md:text-left">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full mb-6 bg-[rgba(55,138,221,0.08)] border border-[rgba(55,138,221,0.2)] animate-fade-up">
            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold tracking-wide bg-[rgba(55,138,221,0.25)] text-[#85B7EB]">NOVO</span>
            <span className="text-[11px] text-white/60 tracking-wide">Analitika & Tabele · Napredne statistike</span>
          </div>

          {/* Headline */}
          <h1 className="text-[clamp(2.4rem,4.5vw,3.8rem)] font-black leading-[1.05] tracking-tighter text-white mb-4 animate-fade-up" style={{ animationDelay: "0.08s" }}>
            Evidencija<br />prisustva i poena<br />
            <span className="bg-linear-to-r from-[#85B7EB] to-[#378ADD] bg-clip-text text-transparent">bez papira.</span>
          </h1>

          {/* Subtitle */}
          <p className="text-base leading-relaxed text-white/50 max-w-md mx-auto md:mx-0 mb-8 animate-fade-up" style={{ animationDelay: "0.16s" }}>
            Tapiz digitalizuje ceo tok — QR skeniranje, bodovne tabele i duboka analitika za asistente i studente FTN-a.
          </p>

          {/* CTA Buttons */}
          <div className="flex flex-wrap justify-center md:justify-start gap-2.5 mb-6 animate-fade-up" style={{ animationDelay: "0.24s" }}>
            {!isLoading && (
              isAuthenticated ? (
                <Link
                  to={user?.role === "assistant" ? "/assistant" : "/dashboard"}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
                >
                  Prelazak na dashboard <ArrowRight size={14} />
                </Link>
              ) : (
                <>
                  <Link
                    to="/register"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-bold text-white bg-linear-to-br from-[#378ADD] to-[#185FA5] shadow-lg shadow-[#378ADD]/30 hover:shadow-xl hover:shadow-[#378ADD]/40 hover:-translate-y-0.5 transition-all duration-150"
                  >
                    Kreirajte nalog <ArrowRight size={14} />
                  </Link>
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold text-white/70 bg-white/10 border border-white/20 hover:bg-white/20 hover:text-white transition-all duration-150"
                  >
                    Imam nalog
                  </Link>
                </>
              )
            )}
          </div>

          {/* App Store buttons */}
          <div className="flex flex-wrap justify-center md:justify-start gap-3 mb-8 animate-fade-up" style={{ animationDelay: "0.32s" }}>
            <AppStoreButton store="apple" />
            <AppStoreButton store="google" />
          </div>

          {/* Feature chips */}
          <div className="flex flex-wrap justify-center md:justify-start gap-4 animate-fade-up" style={{ animationDelay: "0.38s" }}>
            {["QR skeniranje", "Bodovne tabele", "2FA sigurnost", "Analitika"].map((chip, i) => (
              <span key={i} className="flex items-center gap-1.5 text-[11px] text-white/40">
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="#378ADD" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {chip}
              </span>
            ))}
          </div>
        </div>

        {/* Right: Dashboard mockup */}
        <div
          className="mx-auto w-full max-w-[90%] md:max-w-full transition-all duration-500 ease-out animate-fade-up"
          style={{
            animationDelay: "0.2s",
            transform: "perspective(1200px) rotateY(-4deg) rotateX(2deg)",
          }}
          onMouseEnter={(e) => {
            (e.currentTarget as HTMLDivElement).style.transform = "perspective(1200px) rotateY(0deg) rotateX(0deg)";
          }}
          onMouseLeave={(e) => {
            (e.currentTarget as HTMLDivElement).style.transform = "perspective(1200px) rotateY(-4deg) rotateX(2deg)";
          }}
        >
          <DashboardMockup />
        </div>
      </div>
    </section>
  );
}
