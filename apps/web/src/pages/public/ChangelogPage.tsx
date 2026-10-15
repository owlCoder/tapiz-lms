import { useEffect } from "react";
import { LandingNavbarShell } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { ensureNamespace } from "../../i18n/config";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { Brand } from "../../features/landing/components/primitives/Brand";
import { Eyebrow } from "../../features/landing/components/primitives/Eyebrow";
import { HandDrawnMark } from "../../features/landing/components/primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../../features/landing/components/primitives/ThematicGlyphs";
import "../../features/landing/styles/effects.css";
import {
  ChangelogEmptyState,
  ChangelogSkeleton,
  ReleaseTimeline,
  useChangelogReleases,
} from "./changelog";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export default function ChangelogPage() {
  useApplySkin();
  const { releases, loading } = useChangelogReleases();
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation(["misc", "common", "landing"]);

  useEffect(() => {
    ensureNamespace("changelog");
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, []);

  return (
    <>
      <SEOHead title={t("misc:changelog.title")} description={t("misc:changelog.subtitle")} canonical="/changelog" />
      <main className="lp-page lp-legal-page">
        <LandingNavbarShell
          ariaNavLabel={t("common:a11y.legalNavigation")}
          brand={<Brand />}
          containerClassName="lp-container"
          closeMenuLabel={t("landing:navbar.closeMenu")}
          menuLabel={t("landing:navbar.menu")}
          items={[
            { href: "/status", label: t("landing:footer.links.statusPage") },
            { href: "/privacy-policy", label: t("landing:footer.privacy") },
            { href: "/terms-of-service", label: t("landing:footer.terms") },
            { href: "/changelog", label: t("landing:footer.links.changelog") },
          ]}
          onThemeToggle={() => setTheme(theme === "dark" ? "light" : "dark")}
          theme={theme}
          themeLabels={{ dark: t("common:a11y.toggleTheme"), light: t("common:a11y.toggleTheme") }}
          desktopLanguageSwitcher={<LanguageSwitcher variant="full" />}
          mobileLanguageSwitcher={<LanguageSwitcher variant="full" />}
        />

        <section className="lp-section lp-legal-hero">
          <HandDrawnMark variant="swoosh" className="lp-section-mark lp-legal-hero-mark" rotation={-6} />
          <ThematicBgGlyphs sectionClass="lp-legal-hero" />
          <div className="lp-container">
            <div className="lp-legal-hero-inner">
              <Eyebrow>{t("misc:changelog.label")}</Eyebrow>
              <h1>{t("misc:changelog.title")}</h1>
              <p className="lp-legal-hero-intro">{t("misc:changelog.subtitle")}</p>
            </div>
          </div>
        </section>

        <section className="lp-section lp-legal-body">
          <div className="lp-container">
            {loading && <ChangelogSkeleton />}
            {!loading && releases.length === 0 && <ChangelogEmptyState />}
            {!loading && releases.length > 0 && <ReleaseTimeline releases={releases} />}
          </div>
        </section>
      </main>
    </>
  );
}
