import { useNamespace } from "../../../../i18n/useNamespace";
import { Icons } from "@tapizlabs/ui";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { NotificationBell } from "../../ui/feedback/NotificationBell";
import { LanguageSwitcher } from "../../ui/LanguageSwitcher";
import {
  getUserInitials,
  getUserInstitutionLabel,
  getUserInstitutionTooltip,
} from "./utils";

interface DesktopSidebarFooterProps {
  user: AuthUser | null;
  collapsed: boolean;
  isStudent: boolean;
  onSettingsOpen: () => void;
  onGuideOpen: () => void;
  onToggleCollapse: () => void;
  onLogout: () => void;
}

function getRoleLabel(user: AuthUser | null, t: (key: string) => string): string {
  if (user?.role === "assistant") return t("roles.badge_assistant");
  if (user?.role === "faculty_manager") return t("roles.badge_manager");
  if (user?.role === "super_admin") return t("roles.badge_super_admin");
  return t("roles.badge_student");
}

export function DesktopSidebarFooter({
  user,
  collapsed,
  isStudent,
  onSettingsOpen,
  onGuideOpen,
  onToggleCollapse,
  onLogout,
}: DesktopSidebarFooterProps) {
  const { t } = useNamespace("common");
  const { theme, setTheme } = useTheme();
  const initials = getUserInitials(user);
  const institutionLabel = getUserInstitutionLabel(user);
  const institutionTooltip = getUserInstitutionTooltip(user);

  return (
    <div className="shrink-0 border-t border-border p-2.5">
      {!collapsed && (
        <div className="mb-1.5 flex items-stretch justify-between gap-2 px-1 py-2">
          <div className="flex min-w-0 items-stretch gap-2">
            <div
              className="my-auto grid h-7 w-7 shrink-0 place-items-center font-display text-[11px] font-bold text-primary-300"
              style={{
                background: "var(--tapiz-accent-soft)",
                boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-primary-300) 35%, transparent)",
              }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <div className="overflow-hidden text-ellipsis whitespace-nowrap text-xs font-semibold text-txt-1">
                {user?.firstName} {user?.lastName}
              </div>
              <div className="mt-0.5 inline-flex items-center rounded-full border border-primary-300/40 bg-tint-lavender px-2 py-px text-[11px] font-semibold text-primary-300">
                {getRoleLabel(user, t)}
              </div>
              {institutionLabel && (
                <div
                  className="mt-1 inline-flex max-w-full items-center truncate rounded-full border border-signal-400/40 bg-tint-peach px-2 py-px text-[11px] font-semibold text-signal-400"
                  title={institutionTooltip}
                >
                  {institutionLabel}
                </div>
              )}
            </div>
          </div>
          <div className="my-auto flex shrink-0 items-center gap-0.5">
            {isStudent && <NotificationBell className="px-1.5 py-1" />}
            <button
              onClick={onLogout}
              title={t("sidebar.logout")}
              className="flex cursor-pointer border-none bg-transparent p-1.5 text-warn"
            >
              <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.logOut}</span>
            </button>
          </div>
        </div>
      )}

      {collapsed && (
        <div className="flex flex-col items-center gap-2 pb-1">
          <div
            className="grid h-7 w-7 place-items-center font-display text-[11px] font-bold text-primary-300"
            style={{
              background: "var(--tapiz-accent-soft)",
              boxShadow: "inset 0 0 0 1px color-mix(in srgb, var(--color-primary-300) 35%, transparent)",
            }}
            title={[
              `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
              institutionLabel || undefined,
            ].filter(Boolean).join("\n")}
          >
            {initials}
          </div>
          {isStudent && <NotificationBell className="px-1.5 py-1" />}
        </div>
      )}

      <div className={`flex items-center ${collapsed ? "flex-col justify-center gap-1.5" : "justify-between"}`}>
        <button
          onClick={onSettingsOpen}
          title={t("sidebar.settings")}
          className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3 hover:text-primary-300"
        >
          <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.gear}</span>
        </button>

        <LanguageSwitcher variant="compact" collapsed />

        <button
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
          title={theme === "dark" ? t("sidebar.lightTheme") : t("sidebar.darkTheme")}
          className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3 hover:text-primary-300"
        >
          <span className="inline-flex h-4 w-4 items-center justify-center">
            {theme === "dark" ? (
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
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
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
              >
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
            <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.info}</span>
          </button>
        )}

        <button
          onClick={onToggleCollapse}
          title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
          className="flex cursor-pointer border-none bg-transparent p-1.5 text-txt-3 hover:text-primary-300"
        >
          <span className="inline-flex h-4 w-4 items-center justify-center">
            <svg
              className={`h-4 w-4 transition-transform duration-200 ease-in-out ${collapsed ? "rotate-180" : ""}`}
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
            <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.logOut}</span>
          </button>
        )}
      </div>
    </div>
  );
}
