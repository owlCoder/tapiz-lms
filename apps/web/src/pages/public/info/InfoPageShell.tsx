import type { ReactNode } from "react";
import { LandingNavbarShell } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { useTheme } from "../../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../../shared/components/ui/LanguageSwitcher";
import { Brand } from "../../../features/landing/components/primitives/Brand";
import { PoweredBy } from "../../../shared/components/ui/PoweredBy";
import "../../../features/landing/styles/effects.css";
import "./infoPages.css";

/**
 * Frame for the public information pages (status, privacy, terms, changelog): the landing
 * sheet over the frame, one navbar linking the four pages, and the page content.
 */
export function InfoPageShell({ className = "", children }: { className?: string; children: ReactNode }) {
  const { theme, setTheme } = useTheme();
  // useNamespace (not a bare useTranslation) so the landing bundle is fetched on direct visits.
  const { t } = useNamespace(["landing", "common"]);

  return (
    <main className={`lp-page lp-framed ${className}`.trim()}>
      <div className="lp-sheet">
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
          themeLabels={{ dark: t("landing:navbar.toggleTheme"), light: t("landing:navbar.toggleTheme") }}
          desktopLanguageSwitcher={<LanguageSwitcher variant="full" />}
          mobileLanguageSwitcher={<LanguageSwitcher variant="full" />}
        />
        {children}
        <footer className="flex justify-center px-6 py-6 text-xs text-txt-2">
          <PoweredBy />
        </footer>
      </div>
    </main>
  );
}

/** The gradient hero panel shared by the information pages. */
export function InfoPageHero({ eyebrow, title, intro, meta }: { eyebrow: string; title: string; intro: string; meta?: ReactNode }) {
  return (
    <section className="ip-hero">
      <div className="lp-container">
        <div className="ip-hero-inner">
          <p className="ip-eyebrow"><span aria-hidden="true" />{eyebrow}</p>
          <h1>{title}</h1>
          <p className="ip-intro">{intro}</p>
          {meta ? <div className="ip-meta">{meta}</div> : null}
        </div>
      </div>
    </section>
  );
}
