import { Icons } from "../../../icons/LayoutIcons";
import type { ReactNode } from "react";
import type { UserNavBarInfo } from "../../../../../types/UserNavBarInfo";

interface MobileDrawerAccountActionsProps {
  user: UserNavBarInfo | null;
  isDarkTheme: boolean;
  settingsLabel: string;
  themeLabel: string;
  guideLabel: string;
  logoutLabel: string;
  onSettings: () => void;
  onToggleTheme: () => void;
  onGuide?: () => void;
  onLogout: () => void;
}

interface ActionButtonProps {
  label: string;
  icon: ReactNode;
  onClick: () => void;
  warn?: boolean;
}

function ActionButton({ label, icon, onClick, warn = false }: ActionButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center gap-2 border p-3 transition-all active:scale-95 ${
        warn
          ? "border-warn/30 bg-warn/10 text-warn hover:bg-warn/20"
          : "border-border bg-ink-200 text-txt-2 hover:bg-ink-300"
      }`}
    >
      <span className={`flex items-center justify-center [&_svg]:h-8 [&_svg]:w-8 ${warn ? "text-warn" : "text-txt-3"}`}>
        {icon}
      </span>
      <span className={`text-center font-mono text-[11px] font-medium ${warn ? "text-warn" : "text-txt-2"}`}>
        {label}
      </span>
    </button>
  );
}

export function MobileDrawerAccountActions({
  user,
  isDarkTheme,
  settingsLabel,
  themeLabel,
  guideLabel,
  logoutLabel,
  onSettings,
  onToggleTheme,
  onGuide,
  onLogout,
}: MobileDrawerAccountActionsProps) {
  const canShowGuide = Boolean(
    onGuide &&
    (user?.role === "assistant" || user?.role === "faculty_manager" || user?.role === "super_admin"),
  );

  return (
    <>
      <div className="grid grid-cols-3 gap-3 px-4">
        <ActionButton
          label={settingsLabel}
          icon={Icons.gear}
          onClick={onSettings}
        />
        <ActionButton
          label={themeLabel}
          onClick={onToggleTheme}
          icon={
            isDarkTheme ? (
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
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
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
              </svg>
            )
          }
        />
        {canShowGuide && onGuide && (
          <ActionButton
            label={guideLabel}
            icon={Icons.info}
            onClick={onGuide}
          />
        )}
        <ActionButton
          warn
          label={logoutLabel}
          icon={Icons.logOut}
          onClick={onLogout}
        />
      </div>
    </>
  );
}
