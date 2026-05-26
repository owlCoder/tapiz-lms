import { useEffect, useMemo, useRef, useState } from "react";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useAuth } from "../../../../features/auth/hooks/useAuth";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { DesktopNav, MobileDrawer, NavbarActions, NavbarBrand } from "./components";
import { createNavigationItems, createProductItems } from "./navbarItems";

export function Navbar() {
  const { t } = useNamespace("landing");
  const { user, isAuthenticated, isLoading } = useAuth();
  const { theme, setTheme } = useTheme();
  const [productOpen, setProductOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const productItems = useMemo(() => createProductItems(t), [t]);
  const navigationItems = useMemo(() => createNavigationItems(t), [t]);
  const dashboardHref = user?.role === "assistant" ? "/assistant" : "/dashboard";

  useEffect(() => {
    const handlePointerDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) setProductOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  return (
    <>
      <header className="landing-nav fixed left-0 right-0 top-0 z-50 bg-white opacity-95 backdrop-blur-4xl transition-all duration-300">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
          <NavbarBrand />
          <DesktopNav
            productItems={productItems}
            navigationItems={navigationItems}
            productOpen={productOpen}
            t={t}
            dropdownRef={dropdownRef}
            onProductOpenChange={setProductOpen}
          />
          <NavbarActions
            dashboardHref={dashboardHref}
            isAuthenticated={isAuthenticated}
            isLoading={isLoading}
            mobileOpen={mobileOpen}
            theme={theme}
            t={t}
            onMobileToggle={() => setMobileOpen((open) => !open)}
            onThemeChange={setTheme}
          />
        </div>
      </header>

      <MobileDrawer
        dashboardHref={dashboardHref}
        isAuthenticated={isAuthenticated}
        isLoading={isLoading}
        navigationItems={navigationItems}
        open={mobileOpen}
        productItems={productItems}
        t={t}
        onClose={() => setMobileOpen(false)}
      />
    </>
  );
}
