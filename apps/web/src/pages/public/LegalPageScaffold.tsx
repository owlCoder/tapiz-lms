import { useLayoutEffect } from "react";
import { LandingNavbarShell } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { SEOHead } from "../../shared/components/seo/SEOHead";
import { useTheme } from "../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../shared/components/ui/LanguageSwitcher";
import { Brand } from "../../features/landing/components/primitives/Brand";
import { Eyebrow } from "../../features/landing/components/primitives/Eyebrow";
import { HandDrawnMark } from "../../features/landing/components/primitives/HandDrawnMark";
import { ThematicBgGlyphs } from "../../features/landing/components/primitives/ThematicGlyphs";
import "../../features/landing/styles/effects.css";
import { useApplySkin } from "../../shared/hooks/useApplySkin";

export type LegalSection = { title: string; text: string };

function LegalParagraphs({ text }: { text: string }) {
  return (
    <>
      {text.split(/\n\s*\n/).filter(Boolean).map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </>
  );
}

function legalTitle(title: string) {
  return title.replace(/^\s*\d+[).\s]+/, "");
}

export function LegalPageScaffold({
  canonical,
  title,
  intro,
  sections,
  lastUpdated,
  labels,
}: {
  canonical: string;
  title: string;
  intro: string;
  sections: LegalSection[];
  lastUpdated: string;
  backLabel?: string;
  labels: {
    status: string;
    privacy: string;
    terms: string;
    changelog: string;
  };
}) {
  useApplySkin();
  const { theme, setTheme } = useTheme();
  const { t } = useTranslation("common");
  const { t: tLanding } = useTranslation("landing");

  useLayoutEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [canonical]);

  return (
    <>
      <SEOHead title={title} description={intro} canonical={canonical} />
      <main className="lp-page lp-legal-page">
        <LandingNavbarShell
          ariaNavLabel={t("a11y.legalNavigation")}
          brand={<Brand />}
          containerClassName="lp-container"
          closeMenuLabel={tLanding("navbar.closeMenu")}
          menuLabel={tLanding("navbar.menu")}
          items={[
            { href: "/status", label: labels.status },
            { href: "/privacy-policy", label: labels.privacy },
            { href: "/terms-of-service", label: labels.terms },
            { href: "/changelog", label: labels.changelog },
          ]}
          onThemeToggle={() => setTheme(theme === "dark" ? "light" : "dark")}
          theme={theme}
          themeLabels={{ dark: t("a11y.toggleTheme"), light: t("a11y.toggleTheme") }}
          desktopLanguageSwitcher={<LanguageSwitcher variant="full" />}
          mobileLanguageSwitcher={<LanguageSwitcher variant="full" />}
        />

        <section className="lp-section lp-legal-hero">
          <HandDrawnMark variant="underline" className="lp-section-mark lp-legal-hero-mark" rotation={-4} />
          <ThematicBgGlyphs sectionClass="lp-legal-hero" />
          <div className="lp-container">
            <div className="lp-legal-hero-inner">
              <Eyebrow>Legal</Eyebrow>
              <h1>{title}</h1>
              <p className="lp-legal-hero-intro">{intro}</p>
              <p className="lp-legal-hero-updated">{lastUpdated}</p>
            </div>
          </div>
        </section>

        <section className="lp-section lp-legal-body">
          <div className="lp-container">
            <div className="lp-legal-sections">
              {sections.map((section, index) => (
                <article key={section.title} className="lp-legal-card">
                  <div className="lp-legal-card-head">
                    <span className="lp-legal-card-number">{String(index + 1).padStart(2, "0")}</span>
                    <h2>{legalTitle(section.title)}</h2>
                  </div>
                  <div className="lp-legal-card-body">
                    <LegalParagraphs text={section.text} />
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  );
}
