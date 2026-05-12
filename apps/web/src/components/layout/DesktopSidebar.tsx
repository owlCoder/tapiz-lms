// Collapsible desktop sidebar — Grid Brutalism variant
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

// Map nav labels to 2-digit codes
const NAV_CODES: Record<string, string> = {
  "/assistant":            "01",
  "/assistant/qr":         "02",
  "/assistant/analytics":  "03",
  "/assistant/scores":     "04",
  "/assistant/calendar":   "05",
  "/assistant/students":   "06",
  "/dashboard":            "01",
  "/dashboard/scores":     "02",
  "/dashboard/calendar":   "03",
  "/dashboard/profile":    "04",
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

  return (
    <>
      {showSettings && <SettingsDialog onClose={onSettingsClose} />}
      {showOnboarding && (
        <OnboardingWizard open={showOnboarding} onClose={onOnboardingClose} />
      )}
      <aside
        style={{
          position: "sticky",
          top: 0,
          height: "100vh",
          display: "flex",
          flexDirection: "column",
          flexShrink: 0,
          background: "var(--color-ink-200)",
          borderRight: "1px solid var(--color-border)",
          width: collapsed ? "56px" : "208px",
          transition: "width 0.2s ease",
        }}
      >
        {/* Brand block */}
        <div style={{
          borderBottom: "1px solid var(--color-border)",
          padding: "14px 14px",
          display: "flex",
          alignItems: "center",
          justifyContent: collapsed ? "center" : "space-between",
          height: 56,
        }}>
          {!collapsed && (
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{
                width: 28,
                height: 28,
                background: "var(--color-primary-300)",
                display: "grid",
                placeItems: "center",
                color: "#000",
                fontFamily: "var(--font-display)",
                fontWeight: 700,
                fontSize: 16,
                boxShadow: "2px 2px 0 0 var(--color-signal-400)",
              }}>T</div>
              <div>
                <div style={{ fontFamily: "var(--font-display)", fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>TAPIZ</div>
                <div className="kicker" style={{ marginTop: 1 }}>v2.6 · academia</div>
              </div>
            </div>
          )}
          {collapsed && (
            <div style={{
              width: 28,
              height: 28,
              background: "var(--color-primary-300)",
              display: "grid",
              placeItems: "center",
              color: "#000",
              fontFamily: "var(--font-display)",
              fontWeight: 700,
              fontSize: 16,
              boxShadow: "2px 2px 0 0 var(--color-signal-400)",
            }}>T</div>
          )}
        </div>

        {/* Navigation */}
        <nav style={{ padding: "8px 0", flex: 1, overflowY: "auto" }}>
          {navItems.map((item, idx) => {
            const active = location.pathname === item.to;
            const code = NAV_CODES[item.to] ?? String(idx + 1).padStart(2, "0");
            return (
              <Fragment key={item.to}>
                {item.sectionHeader && !collapsed && (
                  <div style={{
                    padding: "10px 14px 4px",
                    fontFamily: "var(--font-mono)",
                    fontSize: 9,
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    color: "var(--color-txt-4)",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}>
                    <div style={{ flex: 1, height: 1, background: "var(--color-border)" }} />
                    <span>{item.sectionHeader}</span>
                    <div style={{ flex: 1, height: 1, background: "var(--color-border)" }} />
                  </div>
                )}
                {item.sectionHeader && collapsed && (
                  <div style={{ padding: "6px 0", display: "flex", justifyContent: "center" }}>
                    <div style={{ width: 20, height: 1, background: "var(--color-border)" }} />
                  </div>
                )}
                <Link
                  to={item.to}
                  title={collapsed ? item.label : undefined}
                  style={{
                    display: "grid",
                    gridTemplateColumns: collapsed ? "1fr" : "26px 1fr 8px",
                    alignItems: "center",
                    gap: collapsed ? 0 : 8,
                    padding: collapsed ? "10px 0" : "9px 14px",
                    justifyItems: collapsed ? "center" : "start",
                    background: active ? "var(--color-ink-300)" : "transparent",
                    borderLeft: active ? "2px solid var(--color-primary-300)" : "2px solid transparent",
                    paddingLeft: active && !collapsed ? "calc(14px - 2px)" : collapsed ? 0 : 14,
                    color: active ? "var(--color-txt-1)" : "var(--color-txt-3)",
                    textDecoration: "none",
                    fontSize: 13,
                    fontWeight: active ? 600 : 500,
                    transition: "background 0.12s ease, color 0.12s ease, border-color 0.12s ease",
                  }}
                  onMouseEnter={e => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.background = "var(--color-ink-300)";
                      (e.currentTarget as HTMLElement).style.color = "var(--color-txt-1)";
                    }
                  }}
                  onMouseLeave={e => {
                    if (!active) {
                      (e.currentTarget as HTMLElement).style.background = "transparent";
                      (e.currentTarget as HTMLElement).style.color = "var(--color-txt-3)";
                    }
                  }}
                >
                  {!collapsed && (
                    <span style={{
                      fontFamily: "var(--font-mono)",
                      fontSize: 9,
                      letterSpacing: "0.15em",
                      color: active ? "var(--color-primary-300)" : "var(--color-txt-4)",
                    }}>{code}</span>
                  )}
                  <span style={{
                    color: active ? "var(--color-primary-300)" : "inherit",
                    display: "flex",
                    alignItems: "center",
                  }}>
                    {item.icon}
                  </span>
                  {!collapsed && <span style={{ truncate: "ellipsis" }}>{item.label}</span>}
                  {!collapsed && active && (
                    <span style={{ width: 5, height: 5, background: "var(--color-signal-400)" }} />
                  )}
                </Link>
              </Fragment>
            );
          })}
        </nav>

        {/* Footer */}
        <div style={{ borderTop: "1px solid var(--color-border)", padding: 10 }}>
          {/* User row */}
          {!collapsed && (
            <div style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 8,
              padding: "8px 4px",
              marginBottom: 6,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                <div style={{
                  width: 28,
                  height: 28,
                  background: "var(--color-ink-400)",
                  display: "grid",
                  placeItems: "center",
                  fontFamily: "var(--font-display)",
                  fontWeight: 600,
                  fontSize: 11,
                  color: "var(--color-txt-1)",
                  flexShrink: 0,
                }}>
                  {(user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")}
                </div>
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 12, fontWeight: 600, color: "var(--color-txt-1)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {user?.firstName} {user?.lastName}
                  </div>
                  <div className="kicker" style={{ marginTop: 2, color: "var(--color-primary-300)" }}>
                    {user?.role === "assistant" ? "ASISTENT" : "STUDENT"}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 2, flexShrink: 0 }}>
                {isStudent && <NotificationBell className="px-1.5 py-1" />}
                <button
                  onClick={onLogout}
                  title="Odjava"
                  style={{
                    padding: "6px",
                    color: "var(--color-warn)",
                    background: "transparent",
                    border: "none",
                    cursor: "pointer",
                    display: "flex",
                  }}
                >
                  {Icons.logOut}
                </button>
              </div>
            </div>
          )}

          {collapsed && (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, paddingBottom: 4 }}>
              <div style={{
                width: 28,
                height: 28,
                background: "var(--color-ink-400)",
                display: "grid",
                placeItems: "center",
                fontFamily: "var(--font-display)",
                fontWeight: 600,
                fontSize: 11,
                color: "var(--color-txt-1)",
              }}>
                {(user?.firstName?.[0] ?? "") + (user?.lastName?.[0] ?? "")}
              </div>
              {isStudent && <NotificationBell className="px-1.5 py-1" />}
            </div>
          )}

          {/* Icon row */}
          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: collapsed ? "center" : "space-between",
            flexDirection: collapsed ? "column" : "row",
            gap: collapsed ? 6 : 0,
          }}>
            <button
              onClick={onSettingsOpen}
              title="Podešavanja"
              style={{ padding: 6, color: "var(--color-txt-3)", background: "transparent", border: "none", cursor: "pointer", display: "flex" }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--color-primary-300)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-3)")}
            >
              {Icons.gear}
            </button>

            {!isStudent && (
              <button
                onClick={onGuideOpen}
                title="eUputstvo"
                style={{ padding: 6, color: "var(--color-txt-3)", background: "transparent", border: "none", cursor: "pointer", display: "flex" }}
                onMouseEnter={e => (e.currentTarget.style.color = "var(--color-primary-300)")}
                onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-3)")}
              >
                {Icons.info}
              </button>
            )}

            <button
              onClick={onToggleCollapse}
              title={collapsed ? "Proširi meni" : "Skupi meni"}
              style={{ padding: 6, color: "var(--color-txt-3)", background: "transparent", border: "none", cursor: "pointer", display: "flex" }}
              onMouseEnter={e => (e.currentTarget.style.color = "var(--color-primary-300)")}
              onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-3)")}
            >
              <svg
                style={{ width: 14, height: 14, transform: collapsed ? "rotate(180deg)" : "none", transition: "transform 0.2s ease" }}
                fill="none" stroke="currentColor" viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
              </svg>
            </button>

            {collapsed && (
              <button
                onClick={onLogout}
                title="Odjava"
                style={{ padding: 6, color: "var(--color-warn)", background: "transparent", border: "none", cursor: "pointer", display: "flex" }}
              >
                {Icons.logOut}
              </button>
            )}
          </div>
        </div>

        {/* Build watermark */}
        <div style={{
          padding: "4px 10px 8px",
          fontFamily: "var(--font-mono)",
          fontSize: 8,
          letterSpacing: "0.2em",
          color: "var(--color-txt-4)",
          textAlign: "center",
        }}>
          {collapsed ? "TZ" : "TAPIZ · BUILD 26.05.12"}
        </div>
      </aside>
    </>
  );
}
