import { Icons, Palette } from "@tapizlabs/ui";
import type { ReactNode } from "react";
import type { UserNavBarInfo } from "../../../../../types/UserNavBarInfo";

interface MobileDrawerAccountActionsProps {
  user: UserNavBarInfo | null;
  settingsLabel: string;
  appearanceLabel: string;
  guideLabel: string;
  logoutLabel: string;
  onSettings: () => void;
  onAppearance: () => void;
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
      className={`flex items-center gap-2.5 rounded-xl border px-3 py-2.5 shadow-sm transition-[background-color,border-color] active:scale-[0.98] ${
        warn
          ? "border-warn/25 bg-warn/8 text-warn hover:bg-warn/15"
          : "border-border/55 bg-ink-300/30 text-txt-2 hover:bg-ink-300/60"
      }`}
    >
      <span className={`flex items-center justify-center [&_svg]:h-4.5 [&_svg]:w-4.5 ${warn ? "text-warn" : "text-txt-3"}`}>
        {icon}
      </span>
      <span className={`text-xs-plus font-medium ${warn ? "text-warn" : "text-txt-2"}`}>
        {label}
      </span>
    </button>
  );
}

export function MobileDrawerAccountActions({
  user,
  settingsLabel,
  appearanceLabel,
  guideLabel,
  logoutLabel,
  onSettings,
  onAppearance,
  onGuide,
  onLogout,
}: MobileDrawerAccountActionsProps) {
  const canShowGuide = Boolean(
    onGuide &&
    (user?.role === "assistant" || user?.role === "faculty_manager" || user?.role === "super_admin"),
  );

  return (
    <div className="grid grid-cols-2 gap-2 px-4">
      <ActionButton
        label={settingsLabel}
        icon={Icons.gear}
        onClick={onSettings}
      />
      <ActionButton
        label={appearanceLabel}
        icon={<Palette />}
        onClick={onAppearance}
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
  );
}
