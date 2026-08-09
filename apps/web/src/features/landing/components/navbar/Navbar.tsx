import { Fragment, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Activity, ArrowRight, LandingNavbarShell, type LandingNavbarItem } from "@tapizlabs/ui";
import { useAuth } from "../../../auth";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { LandingButton } from "../primitives/LandingButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { MegaMenu, type MegaMenuVariant } from "./MegaMenu";
import { NavAccessibilityToggle } from "./NavAccessibilityToggle";

type DropdownItem = { id: string; label: string; variant: MegaMenuVariant };

const SCROLL_THRESHOLD_PX = 8;

export function Navbar() {
  const { t } = useNamespace("landing");
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();
  const { theme, setTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const anchorPrefix = location.pathname === "/" ? "" : "/";

  // LandingNavbarShell has no built-in scroll-state prop, so this app
  // toggles it locally via `className` (a prop the shell already supports)
  // rather than adding scroll awareness to the DS component itself.
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const dropdowns: DropdownItem[] = [
    { id: "products", label: t("navbar.products"), variant: "products" },
    { id: "solutions", label: t("navbar.features"), variant: "solutions" },
  ];

  const items: LandingNavbarItem[] = [
    ...dropdowns.map(({ id, label, variant }) => ({
      href: `${anchorPrefix}#${id}`,
      label,
      dropdown: (panelId: string) => <MegaMenu id={panelId} variant={variant} />,
      dropdownMobile: <MegaMenu id={`${id}-mobile`} variant={variant} context="mobile" />,
    })),
    { href: `${anchorPrefix}#pricing`, label: t("navbar.pricing") },
    { href: `${anchorPrefix}#faq`, label: t("navbar.faq") },
    { href: "/product-tour", label: t("navbar.productTour") },
  ];

  return (
    <LandingNavbarShell
      ariaNavLabel={t("navbar.menu")}
      brand={<Brand />}
      className={isScrolled ? "is-scrolled" : ""}
      containerClassName="lp-container"
      closeMenuLabel={t("navbar.closeMenu")}
      items={items}
      menuLabel={t("navbar.menu")}
      onThemeToggle={() => setTheme(theme === "dark" ? "light" : "dark")}
      theme={theme}
      themeLabels={{ dark: t("navbar.toggleTheme"), light: t("navbar.toggleTheme") }}
      desktopLanguageSwitcher={<LanguageSwitcher variant="full" />}
      mobileLanguageSwitcher={<LanguageSwitcher variant="full" />}
      desktopActions={(
        <Fragment>
          <NavAccessibilityToggle label={t("navbar.toggleAccessibility")} />
          <Link to="/status" className="lp-icon-button lp-status-compact" title={t("navbar.status")} aria-label={t("navbar.status")}>
            <Activity size={14} aria-hidden="true" />
          </Link>
          {!isAuthenticated && (
            <Link to="/login" className="lp-login-link gap-2">{t("navbar.login")}<ArrowRight size={15} /></Link>
          )}
          <LandingButton href={authTarget.primaryHref} className="lp-nav-primary">{authTarget.primaryLabel}</LandingButton>
        </Fragment>
      )}
      mobileActions={(
        <Fragment>
          <Link to="/status" className="lp-full-button lp-status-mobile">{t("navbar.status")}</Link>
          {!isAuthenticated && (
            <LandingButton href="/login" variant="secondary" className="lp-full-button">
              {t("navbar.login")}
            </LandingButton>
          )}
          <LandingButton href={authTarget.primaryHref} className="lp-full-button">{authTarget.primaryLabel}</LandingButton>
        </Fragment>
      )}
    />
  );
}
