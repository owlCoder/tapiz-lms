// Collapsible desktop sidebar — Grid Brutalism variant
import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { SettingsDialog } from "../ui/modals/SettingsDialog";
import { OnboardingWizard } from "../onboarding/OnboardingWizard";
import { Icons } from "../icons/LayoutIcons";
import type { NavItem } from "../../types/NavItem";
import type { AuthUser } from "../../models/auth/AuthUser";
import { LogoMark } from "../icons";
import { useTheme } from "../../hooks/useTheme";

declare const __APP_VERSION__: string;
const APP_VERSION = __APP_VERSION__;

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

// Map nav labels to 2-digit codes
const NAV_CODES: Record<string, string> = {
  "/assistant": "01",
  "/assistant/qr": "02",
  "/assistant/analytics": "03",
  "/assistant/scores": "04",
  "/assistant/calendar": "05",
  "/assistant/students": "06",
  "/dashboard": "01",
  "/dashboard/scores": "02",
  "/dashboard/calendar": "03",
  "/dashboard/profile": "04",
};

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
  const { theme, setTheme } = useTheme();

  return (
    <>
      {showSettings && <SettingsDialog onClose={onSettingsClose} />}
      {showOnboarding && (
        <OnboardingWizard open={showOnboarding} onClose={onOnboardingClose} />
      )}

      <aside
        className="sticky top-0 flex h-screen shrink-0 flex-col border-r border-border bg-ink-200 transition-[width] duration-200 ease-in-out"
        style={{
          width: collapsed ? "56px" : "224px",
        }}
      >
        {/* Brand block */}
        <div
          className={`flex h-14 items-center border-b border-border1 px-3.5
            collapsed ? "justify-center" : "justify-between"
          }`}
        >
          {!collapsed && (
            <div className="flex items-center gap-2.5">
              <LogoMark size={32} className="bg-primary-900" />

              <div>
                <div
                  className="text-[17px] font-bold tracking-[-0.02em]"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  Tapiz
                </div>

                <div className="kicker mt-px">
                  v{APP_VERSION} · public
                </div>
              </div>
            </div>
          )}

          {collapsed && <LogoMark />}
        </div>

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-1.5">
          {navItems.map((item, idx) => {
            const active = location.pathname === item.to;
            const code =
              NAV_CODES[item.to] ?? String(idx + 1).padStart(2, "0");

            return (
              <Fragment key={item.to}>
                {item.sectionHeader && !collapsed && (
                  <div className="flex items-center gap-1.5 px-3 pb-0.75 pt-1.75 uppercase tracking-[0.2em] text-[9px] text-primary-300">
                    <div className="h-px flex-1 bg-border" />
                    <span style={{ fontFamily: "var(--font-mono)" }}>
                      {item.sectionHeader}
                    </span>
                    <div className="h-px flex-1 bg-border" />
                  </div>
                )}

                {item.sectionHeader && collapsed && (
                  <div className="flex justify-center py-1.5">
                    <div className="h-px w-5 bg-border" />
                  </div>
                )}

                <Link
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  className={`grid items-center text-[13px] no-underline transition-[background,color,border-color] duration-100 ease-in-out ${
                    collapsed
                      ? "justify-items-center px-0 py-2.25"
                      : "gap-1.75 px-3 py-2"
                  } ${
                    active
                      ? "border-l-2 border-primary-300 bg-ink-300 font-semibold text-txt-1"
                      : "border-l-2 border-transparent font-medium text-txt-3"
                  }`}
                  style={{
                    gridTemplateColumns: collapsed
                      ? "1fr"
                      : "22px 18px minmax(0, 1fr) 6px",
                    paddingLeft:
                      active && !collapsed
                        ? "calc(12px - 2px)"
                        : collapsed
                        ? 0
                        : 12,
                  }}
                  onMouseEnter={(e) => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.background =
                        "var(--color-ink-300)";
                      (e.currentTarget as HTMLElement).style.color =
                        "var(--color-txt-1)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.background =
                        "transparent";
                      (e.currentTarget as HTMLElement).style.color =
                        "var(--color-txt-3)";
                    }
                  }}
                >
                  {!collapsed && (
                    <span
                      className={`text-[9px] tracking-[0.15em] ${
                        active
                          ? "text-primary-300"
                          : `text-txt-4`
                      }`}
                      style={{ fontFamily: "var(--font-mono)" }}
                    >
                      {code}
                    </span>
                  )}

                  <span
                    className={`flex items-center ${
                      active
                        ? "text-primary-300"
                        : "text-inherit"
                    }`}
                  >
                    {item.icon}
                  </span>

                  {!collapsed && (
                    <span className="min-w-0 overflow-hidden text-ellipsis whitespace-nowrap">
                      {item.label}
                    </span>
                  )}

                  {!collapsed && active && (
                    <span className="h-1.25 w-1.25 bg-signal-400" />
                  )}
                </Link>
              </Fragment>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="border-t border-border p-2.5">
          {/* User row */}
          {!collapsed && (
            <div className="mb-1.5 flex items-center justify-between gap-2 px-1 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <div
                  className="grid h-7 w-7 shrink-0 place-items-center bg-primary-300 text-[11px] font-bold text-ink-100"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {(user?.firstName?.[0] ?? "") +
                    (user?.lastName?.[0] ?? "")}
                </div>

                <div className="min-w-0">
                  <div className="overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold text-txt-1">
                    {user?.firstName} {user?.lastName}
                  </div>

                  <div className="kicker mt-0.5 text-primary-300">
                    {user?.role === "assistant"
                      ? "ASISTENT"
                      : "STUDENT"}
                  </div>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-0.5">
                {isStudent && (
                  <NotificationBell className="px-1.5 py-1" />
                )}

                <button
                  onClick={onLogout}
                  title="Odjava"
                  className="flex cursor-pointer border-none bg-transparent p-1.5 text-warn"
                >
                  {Icons.logOut}
                </button>
              </div>
            </div>
          )}

          {collapsed && (
            <div className="flex flex-col items-center gap-2 pb-1">
              <div
                className="grid h-7 w-7 place-items-center bg-primary-300 text-[11px] font-bold text-ink-100"
                style={{ fontFamily: "var(--font-display)" }}
              >
                {(user?.firstName?.[0] ?? "") +
                  (user?.lastName?.[0] ?? "")}
              </div>

              {isStudent && (
                <NotificationBell className="px-1.5 py-1" />
              )}
            </div>
          )}

          {/* Icon row */}
          <div
            className={`flex items-center ${
              collapsed
                ? "flex-col justify-center gap-1.5"
                : "justify-between"
            }`}
          >
            <button
              onClick={onSettingsOpen}
              title="Podešavanja"
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3"
              onMouseEnter={(e) =>
                (e.currentTarget.style.color =
                  "var(--color-primary-300)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.color =
                  "var(--color-txt-3)")
              }
            >
              {Icons.gear}
            </button>

            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              title={theme === "dark" ? "Svetla tema" : "Tamna tema"}
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3"
              onMouseEnter={(e) =>
                (e.currentTarget.style.color = "var(--color-primary-300)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.color = "var(--color-txt-3)")
              }
            >
              {theme === "dark" ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="5"/>
                  <line x1="12" y1="1" x2="12" y2="3"/>
                  <line x1="12" y1="21" x2="12" y2="23"/>
                  <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                  <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                  <line x1="1" y1="12" x2="3" y2="12"/>
                  <line x1="21" y1="12" x2="23" y2="12"/>
                  <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                  <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
              ) : (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                </svg>
              )}
            </button>

            {!isStudent && (
              <button
                onClick={onGuideOpen}
                title="eUputstvo"
                className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3"
                onMouseEnter={(e) =>
                  (e.currentTarget.style.color =
                    "var(--color-primary-300)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.color =
                    "var(--color-txt-3)")
                }
              >
                {Icons.info}
              </button>
            )}

            <button
              onClick={onToggleCollapse}
              title={collapsed ? "Proširi meni" : "Skupi meni"}
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3"
              onMouseEnter={(e) =>
                (e.currentTarget.style.color =
                  "var(--color-primary-300)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.color =
                  "var(--color-txt-3)")
              }
            >
              <svg
                className={`h-3.5 w-3.5 transition-transform duration-200 ease-in-out ${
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
            </button>

            {collapsed && (
              <button
                onClick={onLogout}
                title="Odjava"
                className="flex cursor-pointer border-none bg-transparent p-1.5 text-warn"
              >
                {Icons.logOut}
              </button>
            )}
          </div>
        </div>

        {/* Build watermark */}
        <div
          className="px-2.5 pb-2 pt-1 text-center text-[8px] tracking-[0.2em] text-txt-4"
          style={{ fontFamily: "var(--font-mono)" }}
        >
          {collapsed ? "TZ" : "TAPIZ · BUILD " + APP_VERSION}
        </div>
      </aside>
    </>
  );
}