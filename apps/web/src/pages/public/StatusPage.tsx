import { useLayoutEffect, type ReactNode } from "react";
import { Activity, CheckCircle, Clock, Database, ExternalLink, LandingNavbarShell, Shield } from "@tapizlabs/ui";
import { useNamespace } from "../../i18n/useNamespace";
import { useLanguage } from "../../shared/hooks/useLanguage";
import { useTheme } from "../../shared/hooks/useTheme";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { useHealthReadyQuery } from "../../features/dashboard";
import { Brand } from "../../features/landing/components/primitives/Brand";
import { Eyebrow } from "../../features/landing/components/primitives/Eyebrow";
import { HandDrawnMark } from "../../features/landing/components/primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../../features/landing/components/primitives/ThematicGlyphs";

type StatusLabels = {
  operational: string;
  unavailable: string;
};

function StatusPill({ ok, labels }: { ok: boolean; labels: StatusLabels }) {
  return (
    <span className={`lp-status-pill ${ok ? "is-up" : "is-down"}`}>
      <span aria-hidden="true" />
      {ok ? labels.operational : labels.unavailable}
    </span>
  );
}

function ServiceCard({
  icon,
  name,
  description,
  ok,
  labels,
}: {
  icon: ReactNode;
  name: string;
  description: string;
  ok: boolean;
  labels: StatusLabels;
}) {
  return (
    <article className="lp-status-service-card">
      <div className="lp-status-service-icon" aria-hidden="true">{icon}</div>
      <div className="lp-status-service-copy">
        <div className="lp-status-service-title-row">
          <h2>{name}</h2>
          <StatusPill ok={ok} labels={labels} />
        </div>
        <p>{description}</p>
      </div>
    </article>
  );
}

export default function StatusPage() {
  const { t } = useNamespace("misc");
  const { t: tLanding } = useNamespace("landing");
  const { language } = useLanguage();
  const { theme, setTheme } = useTheme();
  const { data, isLoading, isError } = useHealthReadyQuery();

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, []);

  const appOk = !isError;
  const databaseOk = !isError && data?.database.status === "connected";
  const allOk = appOk && databaseOk;
  const labels = { operational: t("status.operational"), unavailable: t("status.unavailable") };
  const locale = language === "sr-Cyrl" ? "sr-Cyrl-RS" : language === "hu" ? "hu-HU" : language === "fr" ? "fr-FR" : language === "en" ? "en-GB" : "sr-Latn-RS";
  const checkedAt = new Date().toLocaleString(locale, { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <>
      <SEOHead title={t("status.title")} description={t("status.intro")} canonical="/status" />
      <main className="lp-page lp-status-page">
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

        <section className="lp-section lp-status-hero">
          <HandDrawnMark variant="swoosh" className="lp-section-mark lp-status-hero-mark" rotation={-7} />
          <ThematicBgGlyphs sectionClass="lp-status-hero" />
          <div className="lp-container">
            <div className="lp-status-hero-inner">
              <div className="lp-status-hero-copy">
                <Eyebrow>{t("status.kicker")}</Eyebrow>
                <h1>{t("status.title")}</h1>
                <p>{t("status.intro")}</p>
              </div>
              <div className="lp-status-health">
                <div className={`lp-status-overall ${isLoading ? "is-loading" : allOk ? "is-up" : "is-down"}`} aria-live="polite">
                  <div className="lp-status-overall-icon" aria-hidden="true">
                    {isLoading ? <Activity size={24} /> : allOk ? <CheckCircle size={24} /> : <Activity size={24} />}
                  </div>
                  <div>
                    <strong>{isLoading ? t("status.loading") : allOk ? t("status.allOk") : t("status.someDown")}</strong>
                    <span>{isLoading ? t("status.checking") : t("status.overallDescription")}</span>
                  </div>
                </div>
                <p className="lp-status-checked"><Clock size={14} aria-hidden="true" /> {t("status.checkedAt", { value: checkedAt })}</p>
              </div>
            </div>
          </div>
        </section>

        <section className="lp-status-insights">
          <div className="lp-container">
            <aside className="lp-status-sidebar">
              <section className="lp-status-note">
                <div className="lp-status-note-icon" aria-hidden="true"><Shield size={20} /></div>
                <h2>{t("status.maintenanceTitle")}</h2>
                <p>{t("status.maintenanceDescription")}</p>
              </section>
              <section className="lp-status-note">
                <div className="lp-status-note-icon" aria-hidden="true"><Clock size={20} /></div>
                <h2>{t("status.incidentsTitle")}</h2>
                <p>{t("status.incidentsDescription")}</p>
                <a href="https://status.tapiz.site" target="_blank" rel="noopener noreferrer" className="lp-status-external-link">
                  {t("status.fullStatusLink")} <ExternalLink size={14} aria-hidden="true" />
                </a>
              </section>
            </aside>
          </div>
        </section>

        <section className="lp-section lp-status-body">
          <div className="lp-container">
            <div className="lp-status-components">
              <div className="lp-section-head">
                <Eyebrow>{t("status.sections.componentsKicker")}</Eyebrow>
                <h2>{t("status.sections.components")}</h2>
                <p>{t("status.componentsIntro")}</p>
              </div>
              <div className="lp-status-services">
                <ServiceCard icon={<Activity size={21} />} name={t("status.app")} description={t("status.appDescription")} ok={appOk} labels={labels} />
                <ServiceCard icon={<Database size={21} />} name={t("status.database")} description={t("status.databaseDescription")} ok={databaseOk} labels={labels} />
              </div>
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
