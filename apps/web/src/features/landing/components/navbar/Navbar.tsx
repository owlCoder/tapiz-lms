import { useRef } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ChevronDown } from "@tapizlabs/ui";
import { useAuth } from "../../../auth";
import { LanguageSwitcher } from "../../../../shared/components/ui/LanguageSwitcher";
import { useNamespace } from "../../../../i18n/useNamespace";
import { Brand } from "../primitives/Brand";
import { LandingButton } from "../primitives/LandingButton";
import { useAuthTarget } from "../../hooks/useAuthTarget";
import { useMegaMenu } from "../../hooks/useMegaMenu";
import { MegaMenu, type MegaMenuVariant } from "./MegaMenu";
import { NavThemeToggle } from "./NavThemeToggle";
import { NavAccessibilityToggle } from "./NavAccessibilityToggle";
import { MobileNavDrawer } from "./MobileNavDrawer";

type DropdownItem = { id: string; label: string; variant: MegaMenuVariant };

export function Navbar() {
  const { t } = useNamespace("landing");
  const { isAuthenticated } = useAuth();
  const authTarget = useAuthTarget();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const megaMenu = useMegaMenu(wrapperRef);

  const dropdowns: DropdownItem[] = [
    { id: "products", label: t("navbar.products"), variant: "products" },
    { id: "solutions", label: t("navbar.solutions"), variant: "solutions" },
  ];

  const flatItems = [
    { label: t("navbar.features"), href: "#features" },
    { label: t("navbar.pricing"), href: "#pricing" },
    { label: t("navbar.faq"), href: "#faq" },
  ];

  return (
    <header className="lp-header">
      <div className="lp-container lp-nav-shell" ref={wrapperRef}>
        <Brand />

        <nav aria-label={t("navbar.menu")} className="lp-nav-links">
          {dropdowns.map((item) => {
            const isOpen = megaMenu.activeMenu === item.id;
            const panelId = `lp-mega-panel-${item.id}`;
            return (
              <div key={item.id} className="lp-nav-dropdown">
                <button
                  type="button"
                  ref={(node) => megaMenu.registerTrigger(item.id, node)}
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => megaMenu.toggle(item.id)}
                  onMouseEnter={() => megaMenu.scheduleOpen(item.id)}
                  onMouseLeave={() => megaMenu.scheduleClose()}
                  className={`lp-nav-link lp-nav-trigger ${isOpen ? "is-open" : ""}`}
                >
                  <span>{item.label}</span>
                  <ChevronDown size={14} />
                </button>

                {isOpen && (
                  <div
                    onMouseEnter={() => megaMenu.open(item.id)}
                    onMouseLeave={() => megaMenu.scheduleClose()}
                  >
                    <MegaMenu id={panelId} variant={item.variant} />
                  </div>
                )}
              </div>
            );
          })}

          {flatItems.map((item) => (
            item.href.startsWith("#")
              ? <a key={item.href} href={item.href} className="lp-nav-link">{item.label}</a>
              : <Link key={item.href} to={item.href} className="lp-nav-link">{item.label}</Link>
          ))}
        </nav>

        <div className="lp-nav-actions">
          <LanguageSwitcher variant="full" />
          <NavAccessibilityToggle label={t("navbar.toggleAccessibility")} />
          <NavThemeToggle label={t("navbar.toggleTheme")} />
          <div className="lp-nav-desktop-actions">
            {!isAuthenticated && (
              <Link to="/login" className="lp-login-link gap-2">{t("navbar.login")}<ArrowRight size={15} /></Link>
            )}
            <LandingButton href={authTarget.primaryHref} className="lp-nav-primary">{authTarget.primaryLabel}</LandingButton>
          </div>
          <MobileNavDrawer items={flatItems} />
        </div>
      </div>
    </header>
  );
}
