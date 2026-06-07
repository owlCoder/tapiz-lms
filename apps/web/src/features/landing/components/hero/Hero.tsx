import { Link } from "react-router-dom";
import { ArrowRight } from "@tapizlabs/ui";
import { useAuth } from "../../../../features/auth";
import { useNamespace } from "../../../../i18n/useNamespace";
import { DashboardMockup } from "./DashboardMockup";

const TRUST_POINTS = ["hero.trustPoints.operations", "hero.trustPoints.security", "hero.trustPoints.rollout"] as const;
const FEATURE_TRACK = ["hero.chips.qr", "hero.chips.scoresheets", "hero.chips.security", "hero.chips.analytics"] as const;

export function Hero() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const metrics = t("hero.metrics", { returnObjects: true }) as Array<{ value: string; label: string }>;
  const tickerItems = [...FEATURE_TRACK, ...FEATURE_TRACK];

  return (
    <section className="landing-section landing-grid-bg px-4 pb-16 pt-28 sm:px-6 md:px-8 lg:pb-24 lg:pt-32">
      <div className="relative z-10 landing-container grid items-center gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] xl:gap-16">
        <div className="max-w-3xl">
          <div className="landing-eyebrow landing-animate-slide mb-6">
            <span>{t("hero.badge")}</span>
            <span className="hidden text-[color:var(--landing-muted)] sm:inline">/ {t("hero.subtitle")}</span>
          </div>

          <h1 className="landing-headline landing-animate-up max-w-4xl text-[clamp(2.65rem,6vw,6.3rem)] [animation-delay:80ms]">
            {t("hero.headline")}
          </h1>

          <p className="landing-copy landing-animate-up mt-6 max-w-2xl text-base md:text-lg [animation-delay:160ms]">
            {t("hero.description")}
          </p>

          <div className="landing-animate-up mt-8 flex w-full flex-col gap-3 sm:w-auto sm:flex-row [animation-delay:220ms]">
            {!isLoading && (
              isAuthenticated ? (
                <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="landing-btn-primary sm:justify-start">
                  {t("hero.goToDashboard")} <ArrowRight size={15} />
                </Link>
              ) : (
                <>
                  <Link to="/register" className="landing-btn-primary sm:justify-start">
                    {t("hero.createAccount")} <ArrowRight size={15} />
                  </Link>
                  <Link to="/login" className="landing-btn-secondary sm:justify-start">
                    {t("hero.haveAccount")}
                  </Link>
                </>
              )
            )}
          </div>

          <div className="brutal-panel landing-stat-grid landing-animate-up mt-8 grid w-full max-w-2xl grid-cols-1 sm:grid-cols-3 [animation-delay:280ms]">
            {metrics.map((metric) => (
              <div key={metric.label} className="px-5 py-4">
                <div className="font-display text-3xl font-black tracking-[-0.05em] text-[color:var(--landing-text)]">{metric.value}</div>
                <div className="mt-1 text-[10px] font-black uppercase tracking-[0.18em] text-[color:var(--landing-subtle)]">{metric.label}</div>
              </div>
            ))}
          </div>

          <div className="landing-animate-up mt-5 grid gap-2 sm:grid-cols-3 [animation-delay:340ms]">
            {TRUST_POINTS.map((key) => (
              <span key={key} className="landing-token-chip flex items-center gap-2 px-3 py-2 text-[11px] font-bold">
                <svg width="13" height="13" viewBox="0 0 13 13" fill="none" aria-hidden="true" className="shrink-0 text-[color:var(--landing-accent)]">
                  <path d="M2.25 6.55l2.7 2.7 5.8-6.05" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                {t(key)}
              </span>
            ))}
          </div>
        </div>

        <div className="relative min-w-0 landing-animate-up [animation-delay:220ms]">
          <DashboardMockup />
        </div>
      </div>

      <div className="relative z-10 mx-auto mt-14 max-w-7xl overflow-hidden px-0 sm:px-0">
        <div className="landing-ticker">
          <div className="landing-ticker-track">
            {tickerItems.map((key, index) => (
              <span key={`${key}-${index}`} className="landing-ticker-item px-6 py-3 text-[11px] font-black uppercase tracking-[0.22em]">
                {t(key)}
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
