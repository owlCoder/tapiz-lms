import type { Language } from "../../../../../shared/hooks/useLanguage";
import type { NavEntry } from "../../../../../types/NavItem";
import type { UserNavBarInfo } from "../../../../../types/UserNavBarInfo";
import { MobileDrawerHeader } from "./MobileDrawerHeader";
import { MobileDrawerAccountActions } from "./MobileDrawerAccountActions";
import { MobileDrawerLanguageSelector } from "./MobileDrawerLanguageSelector";
import { MobileDrawerExtraEntries } from "./MobileDrawerExtraEntries";

interface LanguageOption {
  value: Language;
  label: string;
  short: string;
}

interface MobileDrawerSheetProps {
  user: UserNavBarInfo | null;
  pathname: string;
  roleLabel: string;
  accountLabel: string;
  languageLabel: string;
  settingsLabel: string;
  themeLabel: string;
  guideLabel: string;
  logoutLabel: string;
  languageOptions: LanguageOption[];
  activeLanguage: Language;
  extraEntries: NavEntry[];
  isDarkTheme: boolean;
  onClose: () => void;
  onSettings: () => void;
  onToggleTheme: () => void;
  onGuide?: () => void;
  onLogout: () => void;
  onLanguageChange: (language: Language) => void;
  onSelectEntry: () => void;
}

export function MobileDrawerSheet({
  user,
  pathname,
  roleLabel,
  accountLabel,
  languageLabel,
  settingsLabel,
  themeLabel,
  guideLabel,
  logoutLabel,
  languageOptions,
  activeLanguage,
  extraEntries,
  isDarkTheme,
  onClose,
  onSettings,
  onToggleTheme,
  onGuide,
  onLogout,
  onLanguageChange,
  onSelectEntry,
}: MobileDrawerSheetProps) {
  return (
    <div className="fixed inset-0 z-80 border-t border-primary-100 sm:hidden" onClick={onClose}>
      <div className="absolute inset-0 backdrop-blur-lg transition-all" />
      <div
        className="mobile-drawer-sheet absolute bottom-0 left-0 right-0 flex max-h-[85vh] flex-col border-t border-border bg-ink-100 pb-safe shadow-2xl backdrop-blur-xl animate-[slide-up_0.25s_cubic-bezier(0.2,0.9,0.4,1.1)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="overflow-y-auto py-2">
          <MobileDrawerHeader user={user} roleLabel={roleLabel} onClose={onClose} />

          <div className="mb-4">
            <div className="flex items-center gap-1.5 px-4 pb-2 pt-4">
              <p className="font-mono text-[10px] font-semibold tracking-widest text-txt-3 uppercase">
                {accountLabel}
              </p>
            </div>
            <MobileDrawerAccountActions
              user={user}
              isDarkTheme={isDarkTheme}
              settingsLabel={settingsLabel}
              themeLabel={themeLabel}
              guideLabel={guideLabel}
              logoutLabel={logoutLabel}
              onSettings={onSettings}
              onToggleTheme={onToggleTheme}
              onGuide={onGuide}
              onLogout={onLogout}
            />

            <MobileDrawerLanguageSelector
              label={languageLabel}
              options={languageOptions}
              activeLanguage={activeLanguage}
              onLanguageChange={onLanguageChange}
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
