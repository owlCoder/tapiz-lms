import { useNamespace } from "../../../i18n/useNamespace";
import { useLocation } from "react-router-dom";
import { OnboardingWizard } from "../../../features/onboarding";
import type { NavEntry } from "../../../types/NavItem";
import type { AuthUser } from "../../../models/auth/AuthUser";
import { DesktopSidebarBrand } from "./desktop-sidebar/DesktopSidebarBrand";
import { DesktopSidebarNavigation } from "./desktop-sidebar/DesktopSidebarNavigation";
import { DesktopSidebarFooter } from "./desktop-sidebar/DesktopSidebarFooter";
import { useDesktopSidebarGroups } from "./desktop-sidebar/useDesktopSidebarGroups";
import { PoweredBy } from "../ui/PoweredBy";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

interface DesktopSidebarProps {
  user: AuthUser | null;
  navItems: NavEntry[];
  collapsed: boolean;
  isStudent: boolean;
  showOnboarding: boolean;
  onToggleCollapse: () => void;
  onSettingsOpen: () => void;
  onOnboardingClose: () => void;
  onWhatsNewOpen: () => void;
  onLogout: () => void;
}

export function DesktopSidebar({
  user,
  navItems,
  collapsed,
  isStudent,
  showOnboarding,
  onToggleCollapse,
  onSettingsOpen,
  onOnboardingClose,
  onWhatsNewOpen,
  onLogout,
}: DesktopSidebarProps) {
  const location = useLocation();
  const { t } = useNamespace("common");
  const { openGroups, toggleGroup, openGroup } = useDesktopSidebarGroups(navItems, location.pathname);

  return (
    <>
      {showOnboarding && <OnboardingWizard open={showOnboarding} onClose={onOnboardingClose} />}

      <aside
        className={`sticky top-0 z-20 isolate flex h-screen shrink-0 flex-col overflow-hidden bg-transparent transition-[width,box-shadow] duration-200 ease-in-out ${
          collapsed ? "w-16" : "w-60"
        }`}
      >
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
            onExpandGroup={(key) => {
              openGroup(key);
              onToggleCollapse();
            }}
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

          <div className="flex shrink-0 justify-center px-2 pb-2 text-3xs text-txt-2">
            <PoweredBy compact={collapsed} />
          </div>
        </div>
      </aside>
    </>
  );
}
