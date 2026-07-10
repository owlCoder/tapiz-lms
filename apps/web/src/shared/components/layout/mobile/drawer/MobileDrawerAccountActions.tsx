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
      className={`flex flex-col items-center gap-2 rounded-xl border p-3 transition-all active:scale-95 ${
        warn
          ? "border-warn/30 bg-warn/10 text-warn hover:bg-warn/20"
          : "border-border bg-ink-200 text-txt-2 hover:bg-ink-300"
      }`}
    >
      <span className={`flex items-center justify-center [&_svg]:h-8 [&_svg]:w-8 ${warn ? "text-warn" : "text-txt-3"}`}>
        {icon}
      </span>
      <span className={`text-center text-[12px] font-medium ${warn ? "text-warn" : "text-txt-2"}`}>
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
    <>
      <div className="grid grid-cols-3 gap-3 px-4">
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
    </>
  );
}
