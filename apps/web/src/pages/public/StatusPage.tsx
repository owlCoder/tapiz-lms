import { useLayoutEffect } from "react";
import { Clock, LandingNavbarShell, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useTheme } from "../../shared/hooks/useTheme";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import {
  CORE_COMPONENTS,
  INTEGRATION_COMPONENTS,
  StatusComponentGroup,
  StatusInfoCard,
  StatusOverview,
  useStatusView,
  useSystemStatusQuery,
} from "../../features/status";
import { Brand } from "../../features/landing/components/primitives/Brand";
import { Eyebrow } from "../../features/landing/components/primitives/Eyebrow";
import "../../features/landing/styles/effects.css";
import "../../features/status/styles/status.css";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export default function StatusPage() {
  useApplySkin();
  const { t } = useNamespace("misc");
  const { t: tLanding } = useNamespace("landing");
  const { theme, setTheme } = useTheme();
  const { data, isLoading, isError, isFetching, refetch } = useSystemStatusQuery();
  const view = useStatusView(data, isLoading, isError);

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <>
      <SEOHead title={t("status.title")} description={t("status.intro")} canonical="/status" />
      <main className="lp-page lp-framed st-page">
        <div className="lp-sheet">
          <LandingNavbarShell
            ariaNavLabel={tLanding("navbar.menu")}
            brand={<Brand />}
            containerClassName="lp-container"
            closeMenuLabel={tLanding("navbar.closeMenu")}
            menuLabel={tLanding("navbar.menu")}
            items={[
              { href: "/status", label: t("status.navLabel") },
              { href: "/privacy-policy", label: tLanding("footer.privacy") },
              { href: "/terms-of-service", label: tLanding("footer.terms") },
              { href: "/changelog", label: tLanding("footer.links.changelog") },
            ]}
            onThemeToggle={() => setTheme(theme === "dark" ? "light" : "dark")}
            theme={theme}
            themeLabels={{ dark: tLanding("navbar.toggleTheme"), light: tLanding("navbar.toggleTheme") }}
            desktopLanguageSwitcher={<LanguageSwitcher variant="full" />}
            mobileLanguageSwitcher={<LanguageSwitcher variant="full" />}
          />

          <section className="st-hero">
            <div className="lp-container">
              <StatusOverview
                view={view}
                isError={isError}
                isRefreshing={isFetching}
                onRefresh={() => { void refetch(); }}
                t={t}
              />
            </div>
          </section>

          <section className="lp-section st-body">
            <div className="lp-container">
              <header className="st-section-head">
                <Eyebrow>{t("status.sections.componentsKicker")}</Eyebrow>
                <h2>{t("status.sections.components")}</h2>
                <p>{t("status.componentsIntro")}</p>
              </header>

              <div className="st-layout">
                <div className="st-groups">
                  <StatusComponentGroup label={t("status.sections.core")} keys={CORE_COMPONENTS} view={view} t={t} />
                  <StatusComponentGroup label={t("status.sections.integrations")} keys={INTEGRATION_COMPONENTS} view={view} t={t} />
                </div>
                <aside className="st-aside">
                  <StatusInfoCard
                    icon={<Shield size={18} />}
                    title={t("status.maintenanceTitle")}
                    description={t("status.maintenanceDescription")}
                  />
                  <StatusInfoCard
                    icon={<Clock size={18} />}
                    title={t("status.incidentsTitle")}
                    description={t("status.incidentsDescription")}
                    link={{ href: "https://status.tapiz.site", label: t("status.fullStatusLink") }}
                  />
                </aside>
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
