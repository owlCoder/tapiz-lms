import { useState } from "react";
import { ChevronRight, Icons, Info, Languages, Megaphone } from "@tapizlabs/ui";
import { hasUnseenWhatsNew } from "../../../../features/whats-new/storage";
import { useNamespace } from "../../../../i18n/useNamespace";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import { useLanguage } from "../../../hooks/useLanguage";
import { AccountAbout } from "./AccountAbout";
import { AccountAccentRow } from "./AccountAccentRow";
import { AccountLanguages } from "./AccountLanguages";
import { AccountRow } from "./AccountRow";
import { AccountSubView } from "./AccountSubView";
import { AccountThemeRow } from "./AccountThemeRow";
import { getUserInstitutionLabel, getUserInstitutionTooltip } from "./institution";
import { LanguageFlag } from "./LanguageFlag";
import { LANGUAGES } from "./languages";
import "./account.css";

declare const __APP_VERSION__: string;

export interface AccountActions {
  onSettings: () => void;
  onWhatsNew: () => void;
  onLogout: () => void;
}

function roleKey(role: AuthUser["role"] | undefined) {
  if (role === "assistant") return "roles.badge_assistant";
  if (role === "faculty_manager") return "roles.badge_manager";
  if (role === "super_admin") return "roles.badge_super_admin";
  return "roles.badge_student";
}

/** The popup under the initials: one line each, with a second page for language and about. */
export function AccountPanel({ user, onSettings, onWhatsNew, onLogout, onClose }: AccountActions & { user: AuthUser | null; onClose: () => void }) {
  const { t } = useNamespace("common");
  const { language } = useLanguage();
  const [view, setView] = useState<"main" | "language" | "about">("main");
  const name = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
  const institution = getUserInstitutionLabel(user);
  const chevron = <ChevronRight size={15} />;
  const run = (action: () => void) => () => {
    onClose();
    action();
  };
  const back = () => setView("main");

  if (view === "language") {
    return <AccountSubView title={t("language.label")} onBack={back}><AccountLanguages onPicked={back} /></AccountSubView>;
  }
  if (view === "about") {
    return <AccountSubView title={t("sidebar.about")} onBack={back}><AccountAbout onNavigate={onClose} /></AccountSubView>;
  }

  return (
    <>
      <div className="app-account-section app-account-who">
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-txt-1">{name}</p>
          {institution && <p className="truncate text-xs text-txt-3" title={getUserInstitutionTooltip(user)}>{institution}</p>}
        </div>
        <span className="app-account-role">{t(roleKey(user?.role))}</span>
      </div>
      <div className="app-account-section">
        <AccountRow icon={Icons.gear} label={t("sidebar.settings")} onClick={run(onSettings)} />
        <AccountRow
          icon={<Megaphone size={16} />}
          label={t("sidebar.whatsNew")}
          end={hasUnseenWhatsNew(__APP_VERSION__) ? <span className="app-account-dot" /> : undefined}
          onClick={run(onWhatsNew)}
        />
      </div>
      <div className="app-account-section">
        <AccountThemeRow />
        <AccountAccentRow />
        <AccountRow
          icon={<Languages size={16} />}
          label={t("language.label")}
          end={<><LanguageFlag language={language} />{LANGUAGES.find((entry) => entry.id === language)?.name}{chevron}</>}
          onClick={() => setView("language")}
        />
        <AccountRow icon={<Info size={16} />} label={t("sidebar.about")} end={chevron} onClick={() => setView("about")} />
      </div>
      <div className="app-account-section">
        <AccountRow icon={Icons.logOut} label={t("sidebar.logout")} className="text-warn!" onClick={run(onLogout)} />
      </div>
    </>
  );
}
