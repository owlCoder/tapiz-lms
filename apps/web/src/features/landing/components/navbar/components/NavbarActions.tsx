import { Link } from "react-router-dom";
import { Menu, Moon, Sun, X } from "../../../../../shared/components/icons";
import { LanguageSwitcher } from "../../../../../shared/components/ui/LanguageSwitcher";
import type { Theme } from "../../../../../contexts/ThemeContext.types";
import type { NavbarTranslationFn } from "../types";

type NavbarActionsProps = {
  dashboardHref: string;
  isAuthenticated: boolean;
  isLoading: boolean;
  mobileOpen: boolean;
  theme: Theme;
  t: NavbarTranslationFn;
  onMobileToggle: () => void;
  onThemeChange: (theme: Theme) => void;
};

export function NavbarActions({
  dashboardHref,
  isAuthenticated,
  isLoading,
  mobileOpen,
  theme,
  t,
  onMobileToggle,
  onThemeChange,
}: NavbarActionsProps) {
  return (
    <div className="flex items-center gap-2">
      <LanguageSwitcher variant="full" />
      <button
        onClick={() => onThemeChange(theme === "dark" ? "light" : "dark")}
        className="bg-transparent p-2 text-txt-4 transition-colors duration-150 hover:text-txt-1"
        aria-label="Toggle theme"
      >
        {theme === "dark" ? <Sun /> : <Moon />}
      </button>

      {!isLoading && !isAuthenticated && (
        <>
          <Link to="/login" className="hidden items-center border border-border px-3.5 py-1.5 text-sm text-txt-3 transition-all duration-150 hover:border-border-hi hover:text-txt-1 md:flex">
            {t("navbar.login")}
          </Link>
          <Link to="/register" className="btn-primary hidden px-4 py-1.5 text-sm md:inline-flex">
            {t("navbar.register")}
          </Link>
        </>
      )}

      {!isLoading && isAuthenticated && (
        <Link to={dashboardHref} className="btn-primary hidden px-4 py-1.5 text-sm md:inline-flex">
          {t("navbar.dashboard")}
        </Link>
      )}

      <button
        className="bg-transparent p-2 text-txt-3 transition-colors hover:text-txt-1 md:hidden"
        onClick={onMobileToggle}
        aria-label={t("navbar.menu")}
      >
        <span
          className="inline-block transition-transform duration-200"
          style={{ transform: mobileOpen ? "rotate(90deg)" : "rotate(0deg)" }}
        >
          {mobileOpen ? <X size={18} /> : <Menu size={18} />}
        </span>
      </button>
    </div>
  );
}
