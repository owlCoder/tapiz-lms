import { useNamespace } from '../../../i18n/useNamespace';
// Collapsible desktop sidebar with accordion groups
import { useState, useMemo } from "react";
import { Link, useLocation } from "react-router-dom";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { SettingsDialog } from "../ui/modals/SettingsDialog";
import { OnboardingWizard } from "../../../features/onboarding/components/OnboardingWizard";
import { Icons } from "../icons/LayoutIcons";
import type { NavEntry } from "../../../types/NavItem";
import type { AuthUser } from "../../../models/auth/AuthUser";
import { LogoMark } from "../icons";
import { useTheme } from "../../../shared/hooks/useTheme";
import { LanguageSwitcher } from "../ui/LanguageSwitcher";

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
  onLogout: () => void;
}

function groupKeyForPath(navItems: NavEntry[], pathname: string): string | null {
  for (const entry of navItems) {
    if (entry.kind === "group") {
      if (entry.group.items.some((i) => i.to === pathname)) {
        return entry.group.key;
      }
    }
  }
  return null;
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
  const { t } = useNamespace('common');
  const { theme, setTheme } = useTheme();

  const activeGroupKey = groupKeyForPath(navItems, location.pathname);
  const [manuallyOpenGroups, setManuallyOpenGroups] = useState<Set<string>>(
    () => new Set(activeGroupKey ? [activeGroupKey] : [])
  );

  const openGroups = useMemo(() => {
    if (!activeGroupKey) return manuallyOpenGroups;
    if (manuallyOpenGroups.has(activeGroupKey)) return manuallyOpenGroups;
    return new Set([activeGroupKey, ...manuallyOpenGroups]);
  }, [activeGroupKey, manuallyOpenGroups]);

  function toggleGroup(key: string) {
    setManuallyOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  return (
    <>
      {showSettings && <SettingsDialog onClose={onSettingsClose} />}
      {showOnboarding && (
        <OnboardingWizard open={showOnboarding} onClose={onOnboardingClose} />
      )}

      <aside
        className="sticky top-0 flex h-screen shrink-0 flex-col border-r border-border bg-ink-200 transition-[width] duration-200 ease-in-out"
        style={{ width: collapsed ? "56px" : "224px" }}
      >
        {/* Brand */}
        <div
          className={`flex h-14 shrink-0 items-center border-b border-border1 px-3.5 ${
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <LogoMark size={32} className="bg-primary-900 text-white" />
              <div>
                <div
                  className="text-[17px] font-bold tracking-[-0.02em]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Tapiz LMS
                </div>
                <div className="kicker mt-px">{t("common.version", { version: APP_VERSION })}</div>
              </div>
            </div>
          )}
          {collapsed && <LogoMark />}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-1.5">
          {navItems.map((entry) => {
            if (entry.kind === "item") {
              const { item } = entry;
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-[13px] no-underline transition-[background,color] duration-100 border-l-2 ${
                    active
                      ? "border-l-primary-300 bg-ink-300 font-semibold text-txt-1"
                      : "border-l-transparent font-medium text-txt-2 hover:bg-ink-300 hover:text-txt-1"
                  } ${collapsed ? "justify-center px-0" : ""}`}
                  style={active && !collapsed ? { paddingLeft: "calc(14px - 2px)" } : undefined}
                >
                  <span 
                    className={`inline-flex h-4 w-4 shrink-0 items-center justify-center ${active ? "text-primary-300" : "text-inherit"}`}
                  >
                    {item.icon}
                  </span>
                  {!collapsed && <span>{item.label}</span>}
                  {!collapsed && active && (
                    <span className="ml-auto h-1.25 w-1.25 shrink-0 bg-signal-400" />
                  )}
                </Link>
              );
            }

            // Group entry
            const { group } = entry;
            const isOpen = openGroups.has(group.key);
            const hasActive = group.items.some((i) => i.to === location.pathname);

            return (
              <div key={group.key}>
                {/* Group header — Link when collapsed, button when expanded */}
                {collapsed ? (
                  <Link
                    to={group.items[0]?.to ?? "#"}
                    title={group.label}
                    className={`flex w-full items-center justify-center px-0 py-2.5 no-underline transition-[background,color] duration-100 ${
                      hasActive
                        ? "text-primary-300"
                        : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
                    }`}
                  >
                    <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
                      {group.icon}
                    </span>
                  </Link>
                ) : (
                <button
                  onClick={() => toggleGroup(group.key)}
                  title={undefined}
                  className={`flex w-full cursor-pointer items-center gap-2.5 border-none bg-transparent px-3.5 py-2.5 text-[13px] font-semibold transition-[background,color] duration-100 ${
                    hasActive
                      ? "text-primary-300"
                      : "text-txt-2 hover:bg-ink-300 hover:text-txt-1"
                  }`}
                >
                  <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center">
                    {group.icon}
                  </span>

                  <>
                    <span className="flex-1 text-left tracking-[0.01em]">
                      {group.label}
                    </span>
                    {/* Chevron */}
                    <svg
                      className={`h-3 w-3 shrink-0 transition-transform duration-150 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2.5}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </>
                </button>
                )}

                {/* Group items — grid trick for smooth height animation */}
                {!collapsed && (
                  <div
                    className="grid transition-[grid-template-rows,opacity] duration-300 ease-in-out"
                    style={{
                      gridTemplateRows: isOpen ? "1fr" : "0fr",
                      opacity: isOpen ? 1 : 0,
                    }}
                  >
                    <div className="overflow-hidden">
                      <div className="pb-0.5">
                        {group.items.map((item) => {
                          const active = location.pathname === item.to;
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              className={`flex items-center gap-2 py-2 pl-9 pr-3.5 text-[13px] no-underline transition-[background,color] duration-100 border-l-2 ${
                                active
                                  ? "border-l-primary-300 bg-ink-300 font-semibold text-txt-1"
                                  : "border-l-transparent font-medium text-txt-3 hover:bg-ink-300 hover:text-txt-1"
                              }`}
                              style={active ? { paddingLeft: "calc(36px - 2px)" } : undefined}
                            >
                              <span
                                className={`inline-flex h-4 w-4 shrink-0 items-center justify-center ${active ? "text-primary-300" : "text-txt-4"}`}
                              >
                                {item.icon}
                              </span>
                              <span className="min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap">
                                {item.label}
                              </span>
                              {active && (
                                <span className="ml-auto h-1.25 w-1.25 shrink-0 bg-signal-400" />
                              )}
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Collapsed: show active dot indicator under group icon */}
                {collapsed && hasActive && (
                  <div className="flex justify-center pb-0.5">
                    <span className="h-1 w-1 bg-signal-400" />
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t border-border p-2.5">
          {/* User row */}
          {!collapsed && (
            <div className="mb-1.5 flex items-stretch justify-between gap-2 px-1 py-2">
              <div className="flex min-w-0 items-stretch gap-2">
                <div
                  className="grid h-7 w-7 shrink-0 my-auto place-items-center bg-primary-300 text-[11px] font-bold text-ink-100"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {(user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")}
                </div>
                <div className="min-w-0">
                  <div className="overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold text-txt-1">
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="mt-0.5 inline-flex items-center font-mono text-[9px] tracking-[.14em] uppercase px-1.5 py-px border border-primary-300/60 text-primary-300">
                    {user?.role === "assistant" ? t("roles.badge_assistant") : user?.role === "faculty_manager" ? t("roles.badge_manager") : user?.role === "super_admin" ? t("roles.badge_super_admin") : t("roles.badge_student")}
                  </div>
                  {(user?.facultyName || user?.facultyShortName || user?.universityName || user?.universityShortName) && (
                    <div
                      className="mt-1 inline-flex items-center font-mono text-[9px] tracking-[.14em] uppercase px-1.5 py-px border border-signal-400/50 text-signal-400 truncate max-w-full"
                      title={[user.facultyName, user.universityName].filter(Boolean).join(" · ") || undefined}
                    >
                      {[
                        user.facultyShortName ?? user.facultyName,
                        user.universityShortName ?? user.universityName,
                      ].filter(Boolean).join(" · ")}
                    </div>
                  )}
                  {user?.facultyLogoUrl && (
                    <div className="mt-2">
                      <img
                        src={user.facultyLogoUrl}
                        alt="Faculty logo"
                        className="faculty-logo"
                        style={{ height: 40, width: "auto", maxWidth: 160, objectFit: "contain" }}
                      />
                    </div>
                  )}
                </div>
              </div>
              <div className="flex shrink-0 my-auto items-center gap-0.5">
                {isStudent && <NotificationBell className="px-1.5 py-1" />}
                <button
                  onClick={onLogout}
                  title={t("sidebar.logout")}
                  className="flex cursor-pointer border-none bg-transparent p-1.5 text-warn"
                >
                  <span className="inline-flex h-4 w-4 items-center justify-center">
                    {Icons.logOut}
                  </span>
                </button>
              </div>
            </div>
          )}

          {collapsed && (
            <div className="flex flex-col items-center gap-2 pb-1">
              <div
                className="grid h-7 w-7 place-items-center bg-primary-300 text-[11px] font-bold text-ink-100"
                style={{ fontFamily: "var(--font-display)" }}
                title={[
                  `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
                  (user?.facultyName || user?.facultyShortName)
                    ? [user.facultyName ?? user.facultyShortName, user.universityName ?? user.universityShortName].filter(Boolean).join(" · ")
                    : undefined,
                ].filter(Boolean).join("\n")}
              >
                {(user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")}
              </div>
              {isStudent && <NotificationBell className="px-1.5 py-1" />}
            </div>
          )}

          {/* Icon row */}
          <div
            className={`flex items-center ${
              collapsed ? "flex-col justify-center gap-1.5" : "justify-between"
            }`}
          >
            <button
              onClick={onSettingsOpen}
              title={t("sidebar.settings")}
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3 hover:text-primary-300"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center">
                {Icons.gear}
              </span>
            </button>

            <LanguageSwitcher variant="compact" collapsed={true} />

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? t("sidebar.lightTheme") : t("sidebar.darkTheme")}
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3 hover:text-primary-300"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center">
                {theme === "dark" ? (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                    <circle cx="12" cy="12" r="5" />
                    <line x1="12" y1="1" x2="12" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="23" />
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
                    <line x1="1" y1="12" x2="3" y2="12" />
                    <line x1="21" y1="12" x2="23" y2="12" />
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
                  </svg>
                ) : (
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-4 w-4">
                    <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
                  </svg>
                )}
              </span>
            </button>

            {!isStudent && (
              <button
                onClick={onGuideOpen}
                title={t("sidebar.guide")}
                className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3 hover:text-primary-300"
              >
                <span className="inline-flex h-4 w-4 items-center justify-center">
                  {Icons.info}
                </span>
              </button>
            )}

            <button
              onClick={onToggleCollapse}
              title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-1 hover:text-primary-300"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center">
                <svg
                  className={`h-4 w-4 transition-transform duration-200 ease-in-out ${
                    collapsed ? "rotate-180" : ""
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                  />
                </svg>
              </span>
            </button>

            {collapsed && (
              <button
                onClick={onLogout}
                title={t("sidebar.logout")}
                className="flex cursor-pointer border-none bg-transparent p-1.5 text-warn"
              >
                <span className="inline-flex h-4 w-4 items-center justify-center">
                  {Icons.logOut}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Build watermark */}
        <div
          className="shrink-0 px-2.5 pb-2 pt-1 text-center text-[8px] tracking-[0.2em] text-txt-4"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {collapsed ? "TZ" : t("common.build", { version: APP_VERSION })}
        </div>
      </aside>
    </>
  );
}