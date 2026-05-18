import { Link } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { ArrowRight, AppleIcon, GooglePlayIcon } from "./LandingIcons";
import { DashboardMockup } from "./DashboardMockup";

function AppStoreButton({ store }: { store: "apple" | "google" }) {
  const isApple = store === "apple";

  return (
    <a
      href="#"
      aria-label={isApple ? "Download on App Store" : "Get on Google Play"}
      className="group inline-flex items-center gap-3 px-4 py-2.5 transition-all duration-200"
      style={{ border: "1px solid var(--color-border-hi)", background: "var(--color-ink-300)" }}
    >
      <span className="transition-colors duration-150" style={{ color: "var(--color-txt-3)" }}>
        {isApple ? <AppleIcon /> : <GooglePlayIcon />}
      </span>
      <div className="text-left">
        <div className="text-[9px] leading-none mb-0.5" style={{ color: "var(--color-txt-4)" }}>
          {isApple ? "Download on the" : "Get it on"}
        </div>
        <div className="text-[13px] font-semibold leading-none transition-colors duration-150" style={{ color: "var(--color-txt-2)" }}>
          {isApple ? "App Store" : "Google Play"}
        </div>
      </div>
    </a>
  );
}

export function Hero() {
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative min-h-[92vh] flex items-center overflow-hidden pt-28 pb-16 px-6 md:px-8">
      <div className="absolute inset-0 pointer-events-none bg-ink-000" />
      <div
        className="absolute inset-0 pointer-events-none bg-grid opacity-75"
        style={{
          backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />
      <div className="absolute inset-x-0 top-0 h-px bg-primary-300/70" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />

      <div
        className="absolute -right-20 -bottom-9 hidden lg:block w-[58vw] max-w-195 pointer-events-none"
        style={{
          transform: "perspective(1200px) rotateY(-8deg) rotateX(2deg)",
          maskImage: "linear-gradient(to left, transparent 0%, black 18%), linear-gradient(to top, transparent 0%, black 12%)",
          maskComposite: "intersect",
          WebkitMaskImage: "linear-gradient(to left, transparent 0%, black 18%), linear-gradient(to top, transparent 0%, black 12%)",
          WebkitMaskComposite: "destination-in",
          opacity: 0.92,
        }}
      >
        <DashboardMockup />
      </div>

      <div className="relative z-10 w-full max-w-6xl mx-auto">
        <div className="max-w-2xl flex flex-col items-start text-left">
          <div className="beam-card relative overflow-hidden inline-flex items-center gap-2 px-3.5 py-1.5 mb-6 animate-fade-up"
            style={{ background: "color-mix(in srgb, var(--color-primary-300) 8%, transparent)", border: "1px solid color-mix(in srgb, var(--color-primary-300) 24%, transparent)" }}>
            <span className="px-2 py-0.5 text-[9px] font-bold"
              style={{ background: "color-mix(in srgb, var(--color-signal-400) 18%, transparent)", color: "var(--color-signal-400)" }}>
              NOVO
            </span>
            <span className="text-[11px]" style={{ color: "var(--color-txt-3)" }}>Analitika i tabele · napredne statistike</span>
          </div>

          <h1 className="text-[clamp(2.5rem,6vw,5.8rem)] font-black leading-[0.96] mb-5 animate-fade-up [animation-delay:80ms] tracking-normal"
            style={{ color: "var(--color-txt-1)" }}>
            Digitalna<br />
            <span className="text-primary-300">akademska evidencija</span>
          </h1>

          <p className="text-base md:text-lg leading-relaxed max-w-xl mb-8 animate-fade-up [animation-delay:160ms]"
            style={{ color: "var(--color-txt-3)" }}>
            QR prisustvo, bodovne tabele, izostanci, kalendar i analitika u jednom radnom prostoru za asistente i studente.
          </p>

          <div className="flex flex-wrap gap-2.5 mb-6 animate-fade-up [animation-delay:240ms]">
            {!isLoading && (
              isAuthenticated ? (
                <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="btn-primary gap-2 text-sm">
                  Prelazak na dashboard <ArrowRight size={14} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary gap-2 text-sm">
                    Kreirajte nalog <ArrowRight size={14} />
                  </Link>
                  <Link to="/login" className="btn-secondary gap-2 text-sm">
                    Imam nalog
                  </Link>
                </>
              )
            )}
          </div>

          <div className="flex flex-wrap gap-3 mb-8 animate-fade-up [animation-delay:320ms]">
            <AppStoreButton store="apple" />
            <AppStoreButton store="google" />
          </div>

          <div className="flex flex-wrap gap-4 animate-fade-up [animation-delay:380ms]">
            {["QR skeniranje", "Bodovne tabele", "2FA sigurnost", "Analitika"].map((chip) => (
              <span key={chip} className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="var(--color-primary-300)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {chip}
              </span>
            ))}
          </div>

          <div className="mt-10 lg:hidden w-full max-w-xl animate-fade-up animate-delay-200">
            <DashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
}