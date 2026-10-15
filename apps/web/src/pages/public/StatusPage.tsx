import { useLayoutEffect } from "react";
import { Activity, Clock, ExternalLink, LandingNavbarShell, RefreshCw, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useTheme } from "../../shared/hooks/useTheme";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { SystemStatusSummary, useSystemStatusQuery } from "../../features/status";
import { Brand } from "../../features/landing/components/primitives/Brand";
import { Eyebrow } from "../../features/landing/components/primitives/Eyebrow";
import "../../features/landing/styles/effects.css";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export default function StatusPage() {
  useApplySkin();
  const { t } = useNamespace("misc");
  const { t: tLanding } = useNamespace("landing");
  const { theme, setTheme } = useTheme();
  const { data, isLoading, isError } = useSystemStatusQuery();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  return (
    <>
      <SEOHead title={t("status.title")} description={t("status.intro")} canonical="/status" />
      <main className="lp-page lp-status-page lp-framed">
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

          <section className="lp-section lp-status-dashboard">
            <div className="lp-container">
              <div className="lp-status-heading-row">
                <div>
                  <Eyebrow>{t("status.kicker")}</Eyebrow>
                  <h1>{t("status.title")}</h1>
                  <p>{t("status.intro")}</p>
                </div>
                <div className="lp-status-heading-actions">
                  <span><Activity size={14} aria-hidden="true" /> {data && !isError ? new Date(data.checkedAt).toLocaleTimeString() : t("status.checkedAtUnavailable")}</span>
                  <button type="button" className="lp-status-refresh" onClick={() => window.location.reload()}>
                    <RefreshCw size={15} aria-hidden="true" /> {t("status.refresh", "Osveži")}
                  </button>
                </div>
              </div>
              <div className="lp-status-control-panel">
                <SystemStatusSummary snapshot={data} isLoading={isLoading} isError={isError} mode="overall" t={t} />
                <div className="lp-status-control-links">
                  <div><Shield size={17} aria-hidden="true" /><span>{t("status.maintenanceTitle")}</span><small>{t("status.maintenanceDescription")}</small></div>
                  <a href="https://status.tapiz.site" target="_blank" rel="noopener noreferrer">
                    <Clock size={17} aria-hidden="true" /><span>{t("status.incidentsTitle")}</span><small>{t("status.fullStatusLink")} <ExternalLink size={13} aria-hidden="true" /></small>
                  </a>
                </div>
              </div>
            </div>
          </section>

          <section className="lp-section lp-status-body">
            <div className="lp-container">
              <div className="lp-status-components">
                <div className="lp-status-section-head">
                  <Eyebrow>{t("status.sections.componentsKicker")}</Eyebrow>
                  <h2>{t("status.sections.components")}</h2>
                  <p>{t("status.componentsIntro")}</p>
                </div>
                <SystemStatusSummary snapshot={data} isLoading={isLoading} isError={isError} mode="components" t={t} />
              </div>
            </div>
          </section>
        </div>
      </main>
    </>
  );
}
