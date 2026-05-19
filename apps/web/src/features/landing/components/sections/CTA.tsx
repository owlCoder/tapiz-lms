import { Link } from "react-router-dom";
import { useNamespace } from '../../../../i18n/useNamespace';
import { useAuth } from "../../../../features/auth/hooks/useAuth";
import { ArrowRight } from "../icons/LandingIcons";

export function CTA() {
  const { t } = useNamespace('landing');
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="relative w-full py-28 px-6 overflow-hidden" style={{ background: "var(--color-ink-200)" }}>
      {/* Grid */}
      <div className="absolute inset-0 pointer-events-none opacity-40"
        style={{ backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)", backgroundSize: "24px 24px" }} />
      {/* Top line */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: "linear-gradient(90deg, transparent, var(--color-primary-300), transparent)" }} />
      {/* Radial glow */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% 0%, color-mix(in srgb, var(--color-primary-300) 8%, transparent) 0%, transparent 60%)" }} />

      <div className="relative z-10 max-w-3xl mx-auto flex flex-col items-center text-center gap-8">
        <div className="kicker text-primary-300">{t("landing.cta.kicker")}</div>
        <h2 className="font-display text-[clamp(2rem,5vw,3.5rem)] font-bold tracking-[-0.04em] leading-[1.02] text-txt-1">
          <span className="shimmer-text">{t("landing.cta.headline")}</span>
        </h2>
        <p className="font-mono text-xs max-w-md leading-[1.8]" style={{ color: "var(--color-txt-4)" }}>
          {t("landing.cta.description")}
        </p>
        {!isLoading && (
          isAuthenticated ? (
            <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="btn-primary gap-2 text-sm">
              {t("landing.hero.goToDashboard")} <ArrowRight />
            </Link>
          ) : (
            <div className="flex gap-3 justify-center flex-wrap">
              <Link to="/register" className="btn-primary gap-2 text-sm">{t("landing.hero.createAccount")} <ArrowRight /></Link>
              <Link to="/login" className="btn-secondary gap-2 text-sm">{t("landing.hero.haveAccount")}</Link>
            </div>
          )
        )}
      </div>
    </section>
  );
}
