import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import { useAuth } from "../../../../features/auth";
import { useNamespace } from "../../../../i18n/useNamespace";
import { DashboardMockup } from "./DashboardMockup";

export function Hero() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const metrics = t("hero.metrics", { returnObjects: true }) as Array<{ value: string; label: string }>;
  const headlineWords = t("hero.headline").split(" ");

  return (
    <section className="relative flex min-h-[92vh] items-center overflow-hidden px-4 pb-16 pt-28 sm:px-6 md:px-8">
      <div className="absolute inset-0 bg-ink-000" />
      <div className="absolute inset-0 bg-grid opacity-70" style={{ backgroundImage: "linear-gradient(var(--color-border) 1px, transparent 1px), linear-gradient(90deg, var(--color-border) 1px, transparent 1px)", backgroundSize: "28px 28px" }} />
      <div className="absolute left-1/2 top-12 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-primary-300/8 blur-3xl" />
      <div className="absolute bottom-0 left-0 right-0 h-px bg-border" />

      <div className="relative z-10 mx-auto grid w-full max-w-6xl items-center gap-10 lg:grid-cols-[0.94fr_1.06fr]">
        <div className="flex max-w-2xl flex-col items-start text-left">
          <div className="beam-card relative mb-6 inline-flex max-w-full items-center gap-2 overflow-hidden rounded-full border border-primary-300/25 bg-primary-300/8 px-2 py-1.5 animate-fade-up sm:px-3.5">
            <span className="rounded-full bg-signal-400/15 px-2 py-0.5 text-[9px] font-bold uppercase tracking-[0.18em] text-signal-400">
              {t("hero.badge")}
            </span>
            <span className="truncate text-[11px] text-txt-3">{t("hero.subtitle")}</span>
          </div>

          <h1 className="mb-5 text-[clamp(2.6rem,7vw,6.2rem)] font-black leading-[0.94] tracking-[-0.06em] text-txt-1 animate-fade-up [animation-delay:80ms]">
            {headlineWords[0]}<br />
            <span className="shimmer-text">{headlineWords.slice(1).join(" ")}</span>
          </h1>

          <p className="mb-8 max-w-xl text-base leading-8 text-txt-3 animate-fade-up [animation-delay:160ms] md:text-lg">
            {t("hero.description")}
          </p>

          <div className="mb-8 flex flex-wrap gap-2.5 animate-fade-up [animation-delay:240ms]">
            {!isLoading && (
              isAuthenticated ? (
                <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="btn-primary gap-2 text-sm">
                  {t("hero.goToDashboard")} <ArrowRight size={14} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn-primary gap-2 text-sm">
                    {t("hero.createAccount")} <ArrowRight size={14} />
                  </Link>
                  <Link to="/login" className="btn-secondary gap-2 text-sm">
                    {t("hero.haveAccount")}
                  </Link>
                </>
              )
            )}
          </div>

          <div className="grid w-full max-w-xl grid-cols-3 overflow-hidden rounded-3xl border border-border bg-ink-200/60 backdrop-blur animate-fade-up [animation-delay:300ms]">
            {metrics.map((metric) => (
              <div key={metric.label} className="border-r border-border px-4 py-3 last:border-r-0">
                <div className="font-display text-xl font-black text-txt-1">{metric.value}</div>
                <div className="mt-1 text-[10px] uppercase tracking-[0.18em] text-txt-4">{metric.label}</div>
              </div>
            ))}
          </div>

          <div className="mt-6 flex flex-wrap gap-4 animate-fade-up [animation-delay:360ms]">
            {[t("hero.chips.qr"), t("hero.chips.scoresheets"), t("hero.chips.security"), t("hero.chips.analytics")].map((chip) => (
              <span key={chip} className="flex items-center gap-1.5 text-[11px] text-txt-4">
                <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                  <path d="M2 6l3 3 5-5" stroke="var(--color-primary-300)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {chip}
              </span>
            ))}
          </div>
        </div>

        <div className="relative animate-fade-up [animation-delay:220ms] lg:perspective-dramatic">
          <div className="absolute -inset-8 rounded-[3rem] bg-primary-300/10 blur-3xl" />
          <div className="relative animate-float lg:rotate-[-1.5deg]">
            <DashboardMockup />
          </div>
        </div>
      </div>
    </section>
  );
}
