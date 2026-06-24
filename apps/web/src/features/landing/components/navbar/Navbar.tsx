import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Book, CheckSquare, CreditCard, HelpCircle, LandingNavbarShell, Layers } from "@tapizlabs/ui";
import { useAuth } from "../../../auth";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { LandingButton } from "../primitives/LandingButton";
import { titleCaseFirst } from "../primitives/landingUtils";
import { useAuthTarget } from "../../hooks/useAuthTarget";

export function Navbar() {
  const { t } = useNamespace("landing");
  const { theme, setTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();

  const navItems = [
    { label: t("navbar.product"), href: "#product", icon: <Layers size={16} /> },
    { label: t("navbar.features", { defaultValue: titleCaseFirst(t("features.kicker").replace(/^\/\/\s*/, "")) }), href: "#features", icon: <CheckSquare size={16} /> },
    { label: t("navbar.docs"), href: "#modules", icon: <Book size={16} /> },
    { label: t("navbar.pricing"), href: "#pricing", icon: <CreditCard size={16} /> },
    { label: t("navbar.faq"), href: "#faq", icon: <HelpCircle size={16} /> },
  ];

  const handleThemeToggle = () => {
    const root = document.documentElement;
    root.classList.add("tapiz-theme-silent");
    setTheme(theme === "dark" ? "light" : "dark");
    window.setTimeout(() => root.classList.remove("tapiz-theme-silent"), 180);
  };

  return (
    <LandingNavbarShell
      ariaNavLabel="Landing navigation"
      brand={<Brand />}
      containerClassName="lp-container"
      closeMenuLabel="Close menu"
      desktopActions={(
        <Fragment>
          {!isAuthenticated ? <Link to="/login" className="lp-login-link gap-2">{t("navbar.login")}<ArrowRight size={15} /></Link> : null}
          <LandingButton href={authTarget.primaryHref} className="lp-nav-primary">{authTarget.primaryLabel}</LandingButton>
        </Fragment>
      )}
      desktopLanguageSwitcher={<LanguageSwitcher variant="full" />}
      items={navItems}
      menuLabel={t("navbar.menu")}
      mobileActions={(
        <Fragment>
          {!isAuthenticated ? <LandingButton href="/login" variant="secondary">{t("navbar.login")}</LandingButton> : null}
          <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
        </Fragment>
      )}
      mobileDialogLabel={t("navbar.menu")}
      mobileLanguageSwitcher={<LanguageSwitcher variant="full" />}
      mobileNavLabel="Mobile landing navigation"
      onThemeToggle={handleThemeToggle}
      theme={theme}
      themeLabels={{
        dark: "Switch to dark theme",
        light: "Switch to light theme",
      }}
    />
  );
}
