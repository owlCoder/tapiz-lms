import type { NavEntry } from "../../../../../types/NavItem";
import type { UserNavBarInfo } from "../../../../../types/UserNavBarInfo";
import { MobileDrawerHeader } from "./MobileDrawerHeader";
import { MobileDrawerAccountActions } from "./MobileDrawerAccountActions";
import { MobileDrawerExtraEntries } from "./MobileDrawerExtraEntries";

interface MobileDrawerSheetProps {
  user: UserNavBarInfo | null;
  pathname: string;
  roleLabel: string;
  closeLabel: string;
  accountLabel: string;
  settingsLabel: string;
  appearanceLabel: string;
  guideLabel: string;
  logoutLabel: string;
  extraEntries: NavEntry[];
  onClose: () => void;
  onSettings: () => void;
  onAppearance: () => void;
  onGuide?: () => void;
  onLogout: () => void;
  onSelectEntry: () => void;
}

export function MobileDrawerSheet({
  user,
  pathname,
  roleLabel,
  closeLabel,
  accountLabel,
  settingsLabel,
  appearanceLabel,
  guideLabel,
  logoutLabel,
  extraEntries,
  onClose,
  onSettings,
  onAppearance,
  onGuide,
  onLogout,
  onSelectEntry,
}: MobileDrawerSheetProps) {
  return (
    <div className="fixed inset-0 z-80 border-t border-primary-300/15 sm:hidden" onClick={onClose}>
      <div className="absolute inset-0 backdrop-blur-lg transition-all" />
      <div
        className="mobile-drawer-sheet absolute bottom-0 left-0 right-0 flex max-h-[85vh] flex-col rounded-t-2xl border-t border-border/60 bg-ink-100 pb-[env(safe-area-inset-bottom)] shadow-2xl backdrop-blur-xl animate-[slide-up_0.25s_cubic-bezier(0.2,0.9,0.4,1.1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto py-1.5">
          <MobileDrawerHeader user={user} roleLabel={roleLabel} closeLabel={closeLabel} onClose={onClose} />

          <div className="mb-3">
            <div className="flex items-center gap-1.5 px-4 pb-1.5 pt-3">
              <p className="text-[11px] font-semibold text-txt-3">
                {accountLabel}
              </p>
            </div>
            <MobileDrawerAccountActions
              user={user}
              settingsLabel={settingsLabel}
              appearanceLabel={appearanceLabel}
              guideLabel={guideLabel}
              logoutLabel={logoutLabel}
              onSettings={onSettings}
              onAppearance={onAppearance}
              onGuide={onGuide}
              onLogout={onLogout}
            />
          </div>

          <MobileDrawerExtraEntries
            extraEntries={extraEntries}
            pathname={pathname}
            onSelect={onSelectEntry}
          />
        </div>
      </div>
    </div>
  );
}
