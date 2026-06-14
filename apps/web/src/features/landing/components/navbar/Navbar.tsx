import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Book, CheckSquare, CreditCard, HelpCircle, Layers, Menu, Moon, Sun, X } from "@tapizlabs/ui";
import { useAuth } from "../../../auth";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { LandingButton } from "../primitives/LandingButton";
import { titleCaseFirst } from "../primitives/landingUtils";
import { useAuthTarget } from "../../hooks/useAuthTarget";

type NavItem = { label: string; href: string; icon: React.ReactNode };

export function Navbar() {
  const { t } = useNamespace("landing");
  const { theme, setTheme } = useTheme();
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();
  const [open, setOpen] = useState(false);

  const navItems: NavItem[] = [
    { label: t("navbar.product"), href: "#product", icon: <Layers size={16} /> },
    { label: t("navbar.features", { defaultValue: titleCaseFirst(t("features.kicker").replace(/^\/\/\s*/, "")) }), href: "#features", icon: <CheckSquare size={16} /> },
    { label: t("navbar.docs"), href: "#modules", icon: <Book size={16} /> },
    { label: t("navbar.pricing"), href: "#pricing", icon: <CreditCard size={16} /> },
    { label: t("navbar.faq"), href: "#faq", icon: <HelpCircle size={16} /> },
  ];

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  const handleThemeToggle = () => {
    const root = document.documentElement;
    root.classList.add("tapiz-theme-silent");
    setTheme(theme === "dark" ? "light" : "dark");
    window.setTimeout(() => root.classList.remove("tapiz-theme-silent"), 180);
  };

  return (
    <header className="lp-header">
      <div className="lp-container lp-nav-shell">
        <Brand />

        <nav className="lp-nav-links" aria-label="Landing navigation">
          {navItems.map((item) => (
            <a key={item.href} href={item.href}>
              <span aria-hidden="true">{item.icon}</span>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="lp-nav-actions">
          <div className="lp-lang"><LanguageSwitcher variant="full" /></div>
          <button
            type="button"
            className={`lp-theme-toggle is-${theme}`}
            aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
            onClick={handleThemeToggle}
          >
            <span className="lp-theme-track" aria-hidden="true">
              <span className="lp-theme-thumb">
                <Sun size={13} className="lp-theme-sun" />
                <Moon size={13} className="lp-theme-moon" />
              </span>
            </span>
          </button>
          {!isAuthenticated && <Link to="/login" className="lp-login-link">{t("navbar.login")}</Link>}
          <LandingButton href={authTarget.primaryHref} className="lp-nav-primary">{authTarget.primaryLabel}</LandingButton>
          <button type="button" className="lp-mobile-menu" aria-label={t("navbar.menu")} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {open && (
        <div className="lp-mobile-drawer" role="dialog" aria-label={t("navbar.menu")}>
          <div className="lp-mobile-drawer-head">
            <Brand />
            <button type="button" className="lp-icon-button" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button>
          </div>
          <nav aria-label="Mobile landing navigation">
            {navItems.map((item) => (
              <a key={item.href} href={item.href} onClick={() => setOpen(false)}>
                <span aria-hidden="true">{item.icon}</span>
                <span>{item.label}</span>
              </a>
            ))}
          </nav>
          <div className="lp-mobile-drawer-lang"><LanguageSwitcher variant="full" /></div>
          <div className="lp-mobile-drawer-actions">
            {!isAuthenticated && <LandingButton href="/login" variant="secondary">{t("navbar.login")}</LandingButton>}
            <LandingButton href={authTarget.primaryHref}>{authTarget.primaryLabel}</LandingButton>
          </div>
        </div>
      )}
    </header>
  );
}
