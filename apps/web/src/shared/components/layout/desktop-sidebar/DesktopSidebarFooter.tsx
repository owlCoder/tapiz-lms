import { useNamespace } from "../../../../i18n/useNamespace";
import { Icons, Megaphone } from "@tapizlabs/ui";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import { NotificationBell } from "../../ui/feedback/NotificationBell";
import { LanguageSwitcher } from "../../ui/LanguageSwitcher";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import {
  getUserInstitutionLabel,
  getUserInstitutionTooltip,
} from "./utils";

interface DesktopSidebarFooterProps {
  user: AuthUser | null;
  collapsed: boolean;
  isStudent: boolean;
  onSettingsOpen: () => void;
  onWhatsNewOpen: () => void;
  onToggleCollapse: () => void;
  onLogout: () => void;
}

function getRoleLabel(user: AuthUser | null, t: (key: string) => string): string {
  if (user?.role === "assistant") return t("roles.badge_assistant");
  if (user?.role === "faculty_manager") return t("roles.badge_manager");
  if (user?.role === "super_admin") return t("roles.badge_super_admin");
  return t("roles.badge_student");
}

const toolButtonClass =
  "flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-txt-3 transition-[background-color,border-color,color] hover:border-border/50 hover:bg-ink-100/60 hover:text-primary-300";

export function DesktopSidebarFooter({
  user,
  collapsed,
  isStudent,
  onSettingsOpen,
  onWhatsNewOpen,
  onToggleCollapse,
  onLogout,
}: DesktopSidebarFooterProps) {
  const { t } = useNamespace("common");
  const institutionLabel = getUserInstitutionLabel(user);
  const institutionTooltip = getUserInstitutionTooltip(user);

  return (
    <div className="shrink-0 border-t border-border/50 p-2.5">
      {!collapsed && (
        <div className="mb-2 rounded-2xl border border-border/55 bg-ink-300/30 p-3 shadow-sm">
          <div className="flex items-start gap-2.5">
            <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="md" />
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-semibold text-txt-1">
                {user?.firstName} {user?.lastName}
              </div>
              <span className="mt-1 inline-flex items-center rounded-full border border-primary-300/25 bg-primary-300/8 px-2 py-0.5 text-[10px] font-semibold text-primary-300">
                {getRoleLabel(user, t)}
              </span>
              {institutionLabel && (
                <div
                  className="mt-1.5 flex max-w-full items-center gap-1.5 truncate text-[11px] font-medium text-txt-3"
                  title={institutionTooltip}
                >
                  <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-signal-400" />
                  <span className="truncate">{institutionLabel}</span>
                </div>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-0.5">
              {isStudent && <NotificationBell className="px-1.5 py-1" />}
              <button
                type="button"
                onClick={onLogout}
                title={t("sidebar.logout")}
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-warn transition-colors hover:border-warn/20 hover:bg-warn/8"
              >
                <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.logOut}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {collapsed && (
        <div className="mb-2 flex flex-col items-center gap-2 rounded-2xl border border-border/55 bg-ink-300/30 px-1.5 py-2.5 shadow-sm">
          <div
            title={[
              `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim(),
              institutionLabel || undefined,
            ].filter(Boolean).join("\n")}
          >
            <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
          </div>
          {isStudent && <NotificationBell className="px-1.5 py-1" />}
        </div>
      )}

      <div className={`rounded-xl border border-border/45 bg-ink-300/20 p-1 ${collapsed ? "flex flex-col items-center gap-1" : "flex items-center justify-between"}`}>
        <button
          type="button"
          onClick={onSettingsOpen}
          title={t("sidebar.settings")}
          className={toolButtonClass}
        >
          <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.gear}</span>
        </button>

        <LanguageSwitcher variant="compact" collapsed={collapsed} />

        <button
          type="button"
          onClick={onWhatsNewOpen}
          title={t("sidebar.whatsNew")}
          className={toolButtonClass}
        >
          <span className="inline-flex h-4 w-4 items-center justify-center">
            <Megaphone size={14} />
          </span>
        </button>

        <button
          type="button"
          onClick={onToggleCollapse}
          title={collapsed ? t("sidebar.expand") : t("sidebar.collapse")}
          className={toolButtonClass}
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
            type="button"
            onClick={onLogout}
            title={t("sidebar.logout")}
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent bg-transparent text-warn transition-colors hover:border-warn/20 hover:bg-warn/8"
          >
            <span className="inline-flex h-4 w-4 items-center justify-center">{Icons.logOut}</span>
          </button>
        )}
      </div>
    </div>
  );
}
