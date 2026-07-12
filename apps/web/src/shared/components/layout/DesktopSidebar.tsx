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
        className={`sticky top-0 flex h-screen shrink-0 flex-col border-r border-border bg-ink-200 transition-[width] duration-200 ease-in-out ${
          collapsed ? "w-14" : "w-56"
        }`}
      >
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

        <div className="shrink-0 px-2.5 pb-2 pt-1 text-center text-[11px] font-semibold text-txt-4">
          {collapsed ? "TZ" : t("common.build")}
        </div>
      </aside>
    </>
  );
}

