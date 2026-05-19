import { Link } from "react-router-dom";
import { useNamespace } from '../../../../i18n/useNamespace';
import { useAuth } from "../../../../features/auth/hooks/useAuth";
import { ArrowRight } from "../icons/LandingIcons";
import { DashboardMockup } from "./DashboardMockup";

export function Hero() {
  const { t } = useNamespace('landing');
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative min-h-[92vh] flex items-center overflow-hidden pt-28 pb-16 px-4 sm:px-6 md:px-8">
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
        className="absolute -right-20 -bottom-9 hidden lg:block w-[58vw] max-w-195 pointer-events-none animate-float"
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
              {t("landing.hero.badge")}
            </span>
            <span className="text-[11px]" style={{ color: "var(--color-txt-3)" }}>{t("landing.hero.subtitle")}</span>
          </div>

          <h1 className="text-[clamp(2.5rem,6vw,5.8rem)] font-black leading-[0.96] mb-5 animate-fade-up [animation-delay:80ms] tracking-normal"
            style={{ color: "var(--color-txt-1)" }}>
            {t("landing.hero.headline").split(" ")[0]}<br />
            <span className="text-primary-300">{t("landing.hero.headline").split(" ").slice(1).join(" ")}</span>
          </h1>

          <p className="text-base md:text-lg leading-relaxed max-w-xl mb-8 animate-fade-up [animation-delay:160ms]"
            style={{ color: "var(--color-txt-3)" }}>
            {t("landing.hero.description")}
          </p>

          <div className="flex flex-wrap gap-2.5 mb-6 animate-fade-up [animation-delay:240ms]">
            {!isLoading && (
              isAuthenticated ? (
                <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="btn-primary gap-2 text-sm">
                  {t("landing.hero.goToDashboard")} <ArrowRight size={14} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary gap-2 text-sm">
                    {t("landing.hero.createAccount")} <ArrowRight size={14} />
                  </Link>
                  <Link to="/login" className="btn-secondary gap-2 text-sm">
                    {t("landing.hero.haveAccount")}
                  </Link>
                </>
              )
            )}
          </div>

          <div className="flex flex-wrap gap-4 mt-2 animate-fade-up [animation-delay:320ms]">
            {[t("landing.hero.chips.qr"), t("landing.hero.chips.scoresheets"), t("landing.hero.chips.security"), t("landing.hero.chips.analytics")].map((chip) => (
              <span key={chip} className="flex items-center gap-1.5 text-[11px]" style={{ color: "var(--color-txt-4)" }}>
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none">
                  <path d="M2 6l3 3 5-5" stroke="var(--color-primary-300)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {chip}
              </span>
            ))}
          </div>

          <div className="mt-10 lg:hidden w-full max-w-xl animate-fade-up animate-delay-200 animate-float">
            <DashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
