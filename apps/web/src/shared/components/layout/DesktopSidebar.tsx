import { useNamespace } from "../../../i18n/useNamespace";
import { useLocation } from "react-router-dom";
import { SettingsDialog } from "../ui/modals/SettingsDialog";
import { OnboardingWizard } from "../../../features/onboarding";
import type { NavEntry } from "../../../types/NavItem";
import type { AuthUser } from "../../../models/auth/AuthUser";
import { DesktopSidebarBrand } from "./desktop-sidebar/DesktopSidebarBrand";
import { DesktopSidebarNavigation } from "./desktop-sidebar/DesktopSidebarNavigation";
import { DesktopSidebarFooter } from "./desktop-sidebar/DesktopSidebarFooter";
import { useDesktopSidebarGroups } from "./desktop-sidebar/useDesktopSidebarGroups";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

interface DesktopSidebarProps {
  user: AuthUser | null;
  navItems: NavEntry[];
  collapsed: boolean;
  isStudent: boolean;
  showSettings: boolean;
  showOnboarding: boolean;
  onToggleCollapse: () => void;
  onSettingsOpen: () => void;
  onSettingsClose: () => void;
  onOnboardingClose: () => void;
  onGuideOpen: () => void;
  onWhatsNewOpen: () => void;
  onLogout: () => void;
}

export function DesktopSidebar({
  user,
  navItems,
  collapsed,
  isStudent,
  showSettings,
  showOnboarding,
  onToggleCollapse,
  onSettingsOpen,
  onSettingsClose,
  onOnboardingClose,
  onGuideOpen,
  onWhatsNewOpen,
  onLogout,
}: DesktopSidebarProps) {
  const location = useLocation();
  const { t } = useNamespace("common");
  const { openGroups, toggleGroup } = useDesktopSidebarGroups(navItems, location.pathname);

  return (
    <>
      {showSettings && <SettingsDialog onClose={onSettingsClose} onGuideOpen={onGuideOpen} />}
      {showOnboarding && <OnboardingWizard open={showOnboarding} onClose={onOnboardingClose} />}

      <aside
        className={`sticky top-0 z-20 isolate flex h-screen shrink-0 flex-col overflow-hidden border-r border-border/60 bg-ink-200 shadow-[6px_0_24px_rgba(0,0,0,0.035)] transition-[width,box-shadow] duration-200 ease-in-out ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -left-20 -top-24 -z-0 h-64 w-64 rounded-full bg-primary-300/6 blur-3xl" />
        <div className="relative z-10 flex min-h-0 flex-1 flex-col">
          <DesktopSidebarBrand
            collapsed={collapsed}
            versionLabel={t("common.version", { version: APP_VERSION })}
          />

          <DesktopSidebarNavigation
            navItems={navItems}
            pathname={location.pathname}
            collapsed={collapsed}
            openGroups={openGroups}
            onToggleGroup={toggleGroup}
          />

          <DesktopSidebarFooter
            user={user}
            collapsed={collapsed}
            isStudent={isStudent}
            onSettingsOpen={onSettingsOpen}
            onWhatsNewOpen={onWhatsNewOpen}
            onToggleCollapse={onToggleCollapse}
            onLogout={onLogout}
          />

          <div className="shrink-0 px-3 pb-2.5 pt-0.5 text-center text-[10px] font-medium tracking-wide text-txt-4">
            {collapsed ? "TZ" : t("common.build")}
          </div>
        </div>
      </aside>
    </>
  );
}
