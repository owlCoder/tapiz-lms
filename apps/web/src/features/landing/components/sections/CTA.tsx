import { Link } from "react-router-dom";
import { useNamespace } from "../../../../i18n/useNamespace";
import { ArrowRight } from "@tapizlabs/ui";
import { useAuth } from "../../../../features/auth";

export function CTA() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();

  return (
    <section className="landing-section landing-grid-bg w-full px-6 py-24 sm:py-32">
      <div className="relative z-10 mx-auto flex max-w-4xl flex-col items-center gap-8 text-center">
        <div className="landing-eyebrow">{t("cta.kicker")}</div>
        <h2 className="landing-headline text-[clamp(2.2rem,5vw,4.4rem)]">
          {t("cta.headline")}
        </h2>
        <p className="landing-copy max-w-2xl text-base">
          {t("cta.description")}
        </p>
        {!isLoading && (
          isAuthenticated ? (
            <Link to={user?.role === "assistant" ? "/assistant" : "/dashboard"} className="landing-btn-primary">
              {t("hero.goToDashboard")} <ArrowRight />
            </Link>
          ) : (
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/register" className="landing-btn-primary">{t("hero.createAccount")} <ArrowRight /></Link>
              <Link to="/login" className="landing-btn-secondary">{t("hero.haveAccount")}</Link>
            </div>
          )
        )}
      </div>
    </section>
  );
}
