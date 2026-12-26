import { ChevronDown, Globe, Icons, Megaphone, Palette, Check } from "@tapizlabs/ui";
import { useNamespace } from "../../../../i18n/useNamespace";
import { useLanguage, type Language } from "../../../hooks/useLanguage";
import type { AuthUser } from "../../../../models/auth/AuthUser";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import { getUserInstitutionLabel, getUserInstitutionTooltip } from "./institution";
import { useDisclosure } from "./useDisclosure";

declare const __APP_VERSION__: string;

const LANGUAGES: { value: Language; key: string }[] = [
  { value: "sr", key: "language.sr" },
  { value: "sr-Cyrl", key: "language.srCyrl" },
  { value: "en", key: "language.en" },
  { value: "hu", key: "language.hu" },
  { value: "fr", key: "language.fr" },
];

interface UserMenuProps {
  user: AuthUser | null;
  onSettings: () => void;
  onAppearance: () => void;
  onWhatsNew: () => void;
  onGuide?: () => void;
  onLogout: () => void;
}

function roleKey(role: AuthUser["role"] | undefined) {
  if (role === "assistant") return "roles.badge_assistant";
  if (role === "faculty_manager") return "roles.badge_manager";
  if (role === "super_admin") return "roles.badge_super_admin";
  return "roles.badge_student";
}

export function UserMenu({ user, onSettings, onAppearance, onWhatsNew, onGuide, onLogout }: UserMenuProps) {
  const { t } = useNamespace("common");
  const { language, setLanguage } = useLanguage();
  const { open, toggle, close, rootRef, buttonRef } = useDisclosure();
  const name = `${user?.firstName ?? ""} ${user?.lastName ?? ""}`.trim();
  const institution = getUserInstitutionLabel(user);
  const run = (action: () => void) => () => {
    close();
    action();
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-expanded={open}
        aria-label={`${t("sidebar.accountMenu")}: ${name}`}
        className="app-user-button"
      >
        <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} />
        <span className="hidden max-w-40 truncate xl:block">{name}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="app-menu right-0 w-72">
          <div className="border-b border-border px-3 pb-3 pt-1.5">
            <p className="truncate text-sm font-bold text-txt-1">{name}</p>
            <p className="mt-0.5 text-xs font-medium text-txt-3">{t(roleKey(user?.role))}</p>
            {institution && <p className="mt-1 truncate text-xs text-txt-3" title={getUserInstitutionTooltip(user)}>{institution}</p>}
          </div>
          <button type="button" className="app-menu-item" onClick={run(onSettings)}>
            <span className="app-nav-icon" aria-hidden="true">{Icons.gear}</span>{t("sidebar.settings")}
          </button>
          <button type="button" className="app-menu-item" onClick={run(onAppearance)}>
            <Palette size={16} />{t("sidebar.appearance")}
          </button>
          <button type="button" className="app-menu-item" onClick={run(onWhatsNew)}>
            <Megaphone size={16} />{t("sidebar.whatsNew")}
          </button>
          {onGuide && (
            <button type="button" className="app-menu-item" onClick={run(onGuide)}>
              <span className="app-nav-icon" aria-hidden="true">{Icons.info}</span>{t("sidebar.guide")}
            </button>
          )}
          <div className="border-t border-border pt-1" role="group" aria-label={t("language.label")}>
            <p className="flex items-center gap-2 px-3 py-1.5 text-xs font-semibold text-txt-3"><Globe size={14} />{t("language.label")}</p>
            {LANGUAGES.map((option) => (
              <button
                key={option.value}
                type="button"
                lang={option.value}
                aria-pressed={language === option.value}
                className="app-menu-item justify-between"
                onClick={() => setLanguage(option.value)}
              >
                {t(option.key)}
                {language === option.value && <Check size={14} />}
              </button>
            ))}
          </div>
          <div className="border-t border-border pt-1">
            <button type="button" className="app-menu-item text-warn" onClick={run(onLogout)}>
              <span className="app-nav-icon" aria-hidden="true">{Icons.logOut}</span>{t("sidebar.logout")}
            </button>
            <p className="px-3 pb-1 pt-1.5 font-mono text-3xs text-txt-3">{t("common.version", { version: __APP_VERSION__ })}</p>
          </div>
        </div>
      )}
    </div>
  );
}
