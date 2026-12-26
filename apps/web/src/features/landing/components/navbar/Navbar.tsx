import { Fragment, useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Activity, HelpCircle, Layers, LayoutDashboard, Lock, Play, University, UserPlus, LandingNavbarShell, type LandingNavbarItem } from "@tapizlabs/ui";
import { useAuth } from "../../../auth";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { SiteButton } from "../site/SiteButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { NavAccessibilityToggle } from "./NavAccessibilityToggle";

const SCROLL_THRESHOLD_PX = 8;

export function Navbar() {
  const { t } = useNamespace("landing");
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();
  const { theme, setTheme } = useTheme();
  const [isScrolled, setIsScrolled] = useState(false);
  const location = useLocation();
  const anchorPrefix = location.pathname === "/about" ? "" : "/about";

  // LandingNavbarShell has no built-in scroll-state prop, so this app
  // toggles it locally via `className` (a prop the shell already supports)
  // rather than adding scroll awareness to the DS component itself.
  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > SCROLL_THRESHOLD_PX);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const items: LandingNavbarItem[] = [
    { href: `${anchorPrefix}#features`, label: t("navbar.features"), icon: <Layers size={15} /> },
    { href: "/product-tour", label: t("navbar.productTour"), icon: <Play size={15} /> },
    { href: "/integration", label: t("footer.links.forFaculties"), icon: <University size={15} /> },
    { href: `${anchorPrefix}#faq`, label: t("navbar.faq"), icon: <HelpCircle size={15} /> },
  ];
  const primaryIcon = isAuthenticated ? <LayoutDashboard size={16} /> : <UserPlus size={16} />;

  return (
    <LandingNavbarShell
      ariaNavLabel={t("navbar.menu")}
      brand={<Brand />}
      className={isScrolled ? "is-scrolled" : ""}
      containerClassName="site-wrap"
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
          <Link to="/status" className="site-icon-button site-status-link" title={t("navbar.status")} aria-label={t("navbar.status")}>
            <Activity size={16} aria-hidden="true" />
          </Link>
          {!isAuthenticated && (
            <Link to="/login" className="site-login-link">
              <Lock size={15} aria-hidden="true" />
              {t("navbar.login")}
            </Link>
          )}
          <SiteButton to={authTarget.primaryHref} icon={primaryIcon} variant="ink" className="is-compact">
            {isAuthenticated ? authTarget.primaryLabel : t("footer.links.register")}
          </SiteButton>
        </Fragment>
      )}
      mobileActions={(
        <Fragment>
          <SiteButton to="/status" icon={<Activity size={16} />}>{t("navbar.status")}</SiteButton>
          {!isAuthenticated && (
            <SiteButton to="/login" icon={<Lock size={16} />}>{t("navbar.login")}</SiteButton>
          )}
          <SiteButton to={authTarget.primaryHref} icon={primaryIcon} variant="lime">{authTarget.primaryLabel}</SiteButton>
        </Fragment>
      )}
    />
  );
}
