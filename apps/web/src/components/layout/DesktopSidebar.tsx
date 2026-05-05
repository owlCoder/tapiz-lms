// Collapsible desktop sidebar — navigation, user info, and settings.
import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogoSection } from "./logo/LogoSection";
import { LogoMark } from "../icons";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { SettingsDialog } from "../ui/modals/SettingsDialog";
import { OnboardingWizard } from "../onboarding/OnboardingWizard";
import { Icons } from "../icons/LayoutIcons";
import { UserInitialsAvatar } from "./avatar/UserInitialsAvatar";
import type { NavItem } from "../../types/NavItem";
import type { AuthUser } from "../../models/auth/AuthUser";

interface DesktopSidebarProps {
  user: AuthUser | null;
  navItems: NavItem[];
  collapsed: boolean;
  isStudent: boolean;
  showSettings: boolean;
  showOnboarding: boolean;
  onToggleCollapse: () => void;
  onSettingsOpen: () => void;
  onSettingsClose: () => void;
  onOnboardingClose: () => void;
  onGuideOpen: () => void;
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
  onLogout,
}: DesktopSidebarProps) {
  const location = useLocation();

  return (
    <>
      {showSettings && <SettingsDialog onClose={onSettingsClose} />}
      {showOnboarding && (
        <OnboardingWizard open={showOnboarding} onClose={onOnboardingClose} />
      )}
      <aside
        className={`
          sticky top-0 h-screen flex flex-col shrink-0
          bg-white border-r border-gray-200
          transition-all duration-300 ease-in-out
          ${collapsed ? "w-15" : "w-55"}
        `}
      >
        {/* Logo area */}
        <div className={`flex items-center h-14 border-b border-gray-100 px-3 ${collapsed ? "justify-center" : "justify-between"}`}>
          {!collapsed && <LogoSection />}
          {collapsed && <LogoMark size={24} className="bg-primary-700! rounded-md" />}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Fragment key={item.to}>
                {item.sectionHeader && (
                  collapsed ? (
                    <div className="pt-2 pb-1 flex justify-center">
                      <div className="w-5 h-px bg-gray-200" />
                    </div>
                  ) : (
                    <div className={`pt-3 pb-1 px-2 flex gap-x-1.5`}>
                      {item.sectionIcon && (
                        <span className={`text-xs text-gray-600`}>
                          {item.sectionIcon}
                        </span>
                      )}
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-600 select-none">
                        {item.sectionHeader}
                      </p>
                    </div>
                  )
                )}
                <Link
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={[
                    "flex items-center rounded-lg px-2 py-2 text-sm font-medium",
                    "transition-all duration-150 group",
                    collapsed ? "justify-center" : "gap-3",
                    active ? "text-primary-800" : "text-gray-600 hover:bg-gray-50 hover:text-primary-700",
                  ].join(" ")}
                  style={{
                    ...(active && !collapsed ? {
                      background: "linear-gradient(90deg, var(--color-primary-100) 0%, var(--color-primary-50) 60%, transparent 100%)",
                      borderLeft: "3px solid var(--color-primary-600)",
                      paddingLeft: "calc(0.5rem - 3px)",
                      borderRadius: "4px !important",
                    } : {}),
                    ...(active && collapsed ? {
                      background: "linear-gradient(135deg, var(--color-primary-100), var(--color-primary-50))",
                    } : {}),
                  }}
                >
                  <span className={[
                    "shrink-0 transition-all duration-150",
                    active ? "text-primary-700 scale-110 ml-1" : "text-gray-500 group-hover:text-primary-600 group-hover:scale-105",
                  ].join(" ")}>
                    {item.icon}
                  </span>
                  {!collapsed && (
                    <span className="truncate leading-none">{item.label}</span>
                  )}
                  {!collapsed && active && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-600 shrink-0" />
                  )}
                </Link>
              </Fragment>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-gray-100 px-2 py-3 space-y-2">
          {/* Profile section — expanded */}
          {!collapsed && (
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-gray-800 truncate">{user?.firstName} {user?.lastName}</p>
                  <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-500 text-primary-50">
                    {user?.role === "assistant" ? "Nastavno osoblje" : "Student"}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {isStudent && <NotificationBell className="px-1.5 py-1" />}
                <button
                  onClick={onLogout}
                  title="Odjava"
                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                >
                  {Icons.logOut}
                </button>
              </div>
            </div>
          )}

          {/* Profile section — collapsed: avatar + notification only */}
          {collapsed && (
            <div className="flex flex-col items-center gap-3">
              <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
              {isStudent && <NotificationBell className="px-1.5 py-1" />}
            </div>
          )}

          {/* Settings / eUputstvo / Collapse — icon-only row (+ logout last when collapsed) */}
          <div className={`flex items-center ${collapsed ? "flex-col gap-3" : "justify-around"}`}>
            <button
              onClick={onSettingsOpen}
              title="Podešavanja"
              className="p-1.5 text-gray-500 hover:bg-gray-50 hover:text-primary-700 rounded-lg transition-colors group"
            >
              <span className="shrink-0 transition-all duration-150 group-hover:text-primary-600 group-hover:scale-105">
                {Icons.gear}
              </span>
            </button>

            {!isStudent && (
              <button
                onClick={onGuideOpen}
                title="eUputstvo"
                className="p-1.5 text-gray-500 hover:bg-gray-50 hover:text-primary-700 rounded-lg transition-colors group"
              >
                <span className="shrink-0 transition-all duration-150 group-hover:text-primary-600 group-hover:scale-105">
                  {Icons.info}
                </span>
              </button>
            )}

            <button
              onClick={onToggleCollapse}
              title={collapsed ? "Proširi meni" : "Skupi meni"}
              className="p-1.5 text-gray-500 hover:bg-gray-50 hover:text-primary-700 rounded-lg transition-colors group"
            >
              <span className="shrink-0 transition-all duration-150 group-hover:text-primary-600 group-hover:scale-105">
                <svg
                  className={`w-4 h-4 transition-transform duration-300 ${collapsed ? "rotate-180" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                </svg>
              </span>
            </button>

            {/* Logout at the very bottom when collapsed */}
            {collapsed && (
              <button
                onClick={onLogout}
                title="Odjava"
                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors w-full flex justify-center"
              >
                {Icons.logOut}
              </button>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}