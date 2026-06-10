import { Link } from "react-router-dom";
import { FileText } from "@tapizlabs/ui";
import { LanguageSwitcher } from "../../../../../shared/components/ui/LanguageSwitcher";
import type { NavbarItem, NavbarTranslationFn } from "../types";

type MobileDrawerProps = {
  dashboardHref: string;
  isAuthenticated: boolean;
  isLoading: boolean;
  navigationItems: NavbarItem[];
  open: boolean;
  productItems: NavbarItem[];
  t: NavbarTranslationFn;
  onClose: () => void;
};

export function MobileDrawer({ dashboardHref, isAuthenticated, isLoading, navigationItems, open, productItems, t, onClose }: MobileDrawerProps) {
  return (
    <>
      <div
        className="fixed inset-0 z-40 bg-[color-mix(in_srgb,var(--color-ink-000)_72%,transparent)] backdrop-blur-sm transition-opacity duration-300 md:hidden"
        style={{ pointerEvents: open ? "auto" : "none", opacity: open ? 1 : 0 }}
        onClick={onClose}
      />
      <div
        className="fixed left-0 right-0 top-14 z-50 border-b border-[color:var(--landing-border)] bg-[color:var(--landing-surface-strong)] transition-all duration-300 md:hidden"
        style={{ transform: open ? "translateY(0)" : "translateY(-8px)", opacity: open ? 1 : 0, pointerEvents: open ? "auto" : "none" }}
      >
        <div className="flex flex-col gap-1 px-4 py-4">
          <div className="px-3 py-2 font-mono text-[10px] font-bold tracking-widest text-[color:var(--landing-subtle)]">{t("navbar.sections.product")}</div>
          {productItems.map((item) => (
            <a key={item.label} href={item.href} onClick={onClose} className="flex items-center gap-3 border border-transparent px-3 py-2.5 text-[color:var(--landing-muted)] transition-colors hover:border-[color:var(--landing-border)] hover:bg-[color:var(--landing-surface)]">
              <span className="text-[color:var(--landing-accent)] opacity-80">{item.icon}</span>
              <span className="text-sm font-medium">{item.label}</span>
            </a>
          ))}

          <div className="my-2 border-t border-[color:var(--landing-border)]" />
          <div className="px-3 py-2 font-mono text-[10px] font-bold tracking-widest text-[color:var(--landing-subtle)]">{t("navbar.sections.navigation")}</div>
          {navigationItems.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={onClose}
              {...(item.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              className="flex items-center gap-3 border border-transparent px-3 py-2.5 text-sm text-[color:var(--landing-muted)] transition-colors hover:border-[color:var(--landing-border)] hover:bg-[color:var(--landing-surface)]"
            >
              <span className="text-[color:var(--landing-accent)] opacity-80">{item.icon}</span>
              {item.label}
            </a>
          ))}
          <Link to="/news" onClick={onClose} className="flex items-center gap-3 border border-transparent px-3 py-2.5 text-sm text-[color:var(--landing-muted)] transition-colors hover:border-[color:var(--landing-border)] hover:bg-[color:var(--landing-surface)]">
            <span className="text-[color:var(--landing-accent)] opacity-80"><FileText size={14} /></span>
            {t("navbar.newsroom")}
          </Link>

          <div className="my-2 border-t border-[color:var(--landing-border)]" />
          <div className="px-3 py-2 font-mono text-[10px] font-bold tracking-widest text-[color:var(--landing-subtle)]">{t("navbar.sections.language")}</div>
          <div className="px-1 pb-2">
            <LanguageSwitcher variant="full" />
          </div>

          <div className="my-2 border-t border-[color:var(--landing-border)]" />

          {!isLoading && !isAuthenticated && (
            <div className="flex flex-col gap-2 pb-2 pt-1">
              <Link to="/login" onClick={onClose} className="btn-secondary w-full">
                {t("navbar.login")}
              </Link>
              <Link to="/register" onClick={onClose} className="btn-primary w-full">
                {t("navbar.register")}
              </Link>
            </div>
          )}

          {!isLoading && isAuthenticated && (
            <Link to={dashboardHref} onClick={onClose} className="btn-primary mb-2 mt-1 w-full">
              {t("navbar.dashboard")}
            </Link>
          )}
        </div>
      </div>
    </>
  );
}
