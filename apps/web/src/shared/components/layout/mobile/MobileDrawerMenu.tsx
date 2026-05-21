import { useNamespace } from '../../../../i18n/useNamespace';
import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import type { NavEntry, NavItem } from "../../../../types/NavItem";
import { Icons } from "../../icons/LayoutIcons";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import { UserNavBarInfo } from "../../../../types/UserNavBarInfo";
import { User } from "../../icons";
import { useTheme } from "../../../../shared/hooks/useTheme";
import { useLanguage, type Language } from "../../../../shared/hooks/useLanguage";

function flattenNav(entries: NavEntry[]): NavItem[] {
  const items: NavItem[] = [];
  for (const entry of entries) {
    if (entry.kind === "item") items.push(entry.item);
    else items.push(...entry.group.items);
  }
  return items;
}


export const MobileDrawerMenu = ({
  onClose,
  user,
  navItems,
  location,
  onSettingsClick,
  onGuideClick,
  onLogout,
}: {
  isOpen?: boolean;
  onClose: () => void;
  user: UserNavBarInfo | null;
  navItems: NavEntry[];
  location: ReturnType<typeof useLocation>;
  onSettingsClick: () => void;
  onGuideClick?: () => void;
  onLogout: () => void;
}) => {
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const { theme, setTheme } = useTheme();
  const { language, setLanguage } = useLanguage();
  const { t } = useNamespace('common');

  const LANG_OPTIONS: { value: Language; label: string; short: string }[] = [
    { value: 'sr',      label: t('language.sr'),     short: t('language.srShort') },
    { value: 'sr-Cyrl', label: t('language.srCyrl'), short: t('language.srCyrlShort') },
    { value: 'en',      label: t('language.en'),     short: t('language.enShort') },
    { value: 'hu',      label: t('language.hu'),     short: t('language.huShort') },
    { value: 'fr',      label: t('language.fr'),     short: t('language.frShort') },
  ];

  if (navItems.length === 0) return null;

  const allFlat = flattenNav(navItems);
  const primaryItems = allFlat.slice(0, 4);

  const primaryPaths = new Set(primaryItems.map((i) => i.to));
  const extraEntries = navItems
    .map((entry) => {
      if (entry.kind === "item") {
        return primaryPaths.has(entry.item.to) ? null : entry;
      }
      const filtered = entry.group.items.filter((i) => !primaryPaths.has(i.to));
      return filtered.length > 0
        ? { kind: "group" as const, group: { ...entry.group, items: filtered } }
        : null;
    })
    .filter(Boolean) as NavEntry[];

  function roleLabel(role?: string) {
    if (role === "assistant") return t("roles.assistant");
    if (role === "faculty_manager") return t("roles.faculty_manager");
    if (role === "super_admin") return t("roles.super_admin");
    return t("roles.student");
  }

  return (
    <>
      <div className="mobile-nav-bar fixed bottom-0 left-0 right-0 z-40 backdrop-blur-lg border-t shadow-lg sm:hidden pb-safe">
        <div className="flex justify-around items-center px-2 py-2">
          {primaryItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={`flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-all ${
                  active
                    ? "text-primary-600 drop-shadow-sm"
                    : "text-gray-700 hover:text-primary-500"
                }`}
              >
                <span className="flex items-center justify-center [&_svg]:w-7 [&_svg]:h-7">
                  {item.icon}
                </span>
                <span className="text-[11px] font-medium">{item.label}</span>
              </Link>
            );
          })}
          <button
            onClick={() => setShowMoreSheet(true)}
            className="flex flex-col items-center gap-1 px-2 py-1 rounded-lg transition-colors text-gray-700 hover:text-primary-500"
          >
            <span className="text-3xl leading-none">⋮</span>
            <span className="text-[11px] font-medium">{t("mobile.more")}</span>
          </button>
        </div>
      </div>

      {showMoreSheet && (
        <div
          className="sm:hidden fixed inset-0 z-80 border-t border-primary-100"
          onClick={() => setShowMoreSheet(false)}
        >
          <div className="absolute inset-0 backdrop-blur-lg transition-all" />
          <div
            className="mobile-drawer-sheet absolute bottom-0 left-0 right-0 bg-ink-100 backdrop-blur-xl border-t border-border shadow-2xl flex flex-col pb-safe animate-[slide-up_0.25s_cubic-bezier(0.2,0.9,0.4,1.1)] max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto py-2">
              <div className="px-4 py-3 flex items-center gap-3 border-b border-border mb-2 relative">
                <button
                  onClick={() => setShowMoreSheet(false)}
                  className="absolute top-3 right-3 flex items-center justify-center w-8 h-8 transition-colors duration-150"
                  style={{ color: "var(--color-txt-3)", background: "transparent" }}
                  onMouseEnter={e => (e.currentTarget.style.color = "var(--color-txt-1)")}
                  onMouseLeave={e => (e.currentTarget.style.color = "var(--color-txt-3)")}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
                <UserInitialsAvatar
                  firstName={user?.firstName}
                  lastName={user?.lastName}
                  size="lg"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-base font-semibold text-txt-1">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <span className="inline-flex items-center font-mono text-[10px] tracking-widest uppercase px-2 py-0.5 border border-primary-300 text-primary-300">
                    {roleLabel(user?.role)}
                  </span>
                  {(user?.facultyName || user?.facultyShortName) && (
                    <div className="mt-1 flex flex-col gap-0.5">
                      <span className="inline-flex items-center self-start font-mono text-[9px] tracking-[.12em] uppercase px-1.5 py-px border border-border text-txt-3">
                        {user.facultyName ?? user.facultyShortName}
                      </span>
                      {(user.universityName || user.universityShortName) && (
                        <span className="inline-flex items-center self-start font-mono text-[9px] tracking-[.12em] uppercase px-1.5 py-px border border-border text-txt-4">
                          {user.universityName ?? user.universityShortName}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-center gap-1.5 px-4 pt-4 pb-2">
                  <User className="text-txt-3 text-base" />
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-txt-3">
                    {t("mobile.account")}
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-3 px-4">
                  <button
                    onClick={() => { setShowMoreSheet(false); onSettingsClick(); }}
                    className="flex flex-col items-center gap-2 p-3 bg-ink-200 hover:bg-ink-300 border border-border text-txt-2 active:scale-95 transition-all"
                  >
                    <span className="flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8 text-txt-3">
                      {Icons.gear}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-center text-txt-2">{t("mobile.settings")}</span>
                  </button>
                  <button
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="flex flex-col items-center gap-2 p-3 bg-ink-200 hover:bg-ink-300 border border-border text-txt-2 active:scale-95 transition-all"
                  >
                    <span className="flex items-center justify-center text-txt-3">
                      {theme === "dark" ? (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <circle cx="12" cy="12" r="5"/>
                          <line x1="12" y1="1" x2="12" y2="3"/>
                          <line x1="12" y1="21" x2="12" y2="23"/>
                          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                          <line x1="1" y1="12" x2="3" y2="12"/>
                          <line x1="21" y1="12" x2="23" y2="12"/>
                          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                        </svg>
                      ) : (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
                        </svg>
                      )}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-center text-txt-2">
                      {theme === "dark" ? t("mobile.lightTheme") : t("mobile.darkTheme")}
                    </span>
                  </button>
                  {onGuideClick && (user?.role === "assistant" || user?.role === "faculty_manager" || user?.role === "super_admin") && (
                    <button
                      onClick={() => { setShowMoreSheet(false); onGuideClick(); }}
                      className="flex flex-col items-center gap-2 p-3 bg-ink-200 hover:bg-ink-300 border border-border text-txt-2 active:scale-95 transition-all"
                    >
                      <span className="flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8 text-txt-3">
                        {Icons.info}
                      </span>
                      <span className="font-mono text-[11px] font-medium text-center text-txt-2">{t("mobile.guide")}</span>
                    </button>
                  )}
                  <button
                    onClick={() => { setShowMoreSheet(false); onLogout(); }}
                    className="flex flex-col items-center gap-2 p-3 bg-[rgba(255,122,77,.08)] hover:bg-[rgba(255,122,77,.15)] border border-[rgba(255,122,77,.25)] text-warn active:scale-95 transition-all"
                  >
                    <span className="flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8 text-warn">
                      {Icons.logOut}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-center text-warn">{t("mobile.logout")}</span>
                  </button>
                </div>

                {/* Language switcher */}
                <div className="mt-4 px-4">
                  <div className="flex items-center gap-1.5 pb-2">
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-txt-3">
                      {t("language.label")}
                    </p>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {LANG_OPTIONS.map(opt => {
                      const active = opt.value === language;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => setLanguage(opt.value)}
                          className="flex flex-col items-center gap-1 py-2.5 px-1 border transition-colors duration-150 active:scale-95"
                          style={{
                            border: `1px solid ${active ? 'var(--color-primary-300)' : 'var(--color-border)'}`,
                            background: active ? 'rgba(94,231,255,0.07)' : 'var(--color-ink-200)',
                            color: active ? 'var(--color-primary-300)' : 'var(--color-txt-3)',
                          }}
                        >
                          <span className="font-mono text-xs font-bold">{opt.short}</span>
                          <span className="font-mono text-[10px]" style={{ color: active ? 'var(--color-primary-300)' : 'var(--color-txt-4)' }}>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {extraEntries.length > 0 && (
                <div className="mt-2 border-t border-border pt-4">
                  {extraEntries.map((entry) => {
                    if (entry.kind === "item") {
                      const active = location.pathname === entry.item.to;
                      return (
                        <div key={entry.item.to} className="mb-5 px-4">
                          <Link
                            to={entry.item.to}
                            onClick={() => { setShowMoreSheet(false); onClose(); }}
                            className={`flex items-center gap-3 p-3 border transition-all active:scale-95 ${
                              active
                                ? "bg-primary-50 border-primary-300 text-primary-300"
                                : "bg-ink-200 hover:bg-ink-300 border-border text-txt-2"
                            }`}
                          >
                            <span className={`[&_svg]:w-6 [&_svg]:h-6 ${active ? "text-primary-300" : "text-txt-3"}`}>
                              {entry.item.icon}
                            </span>
                            <span className="font-mono text-[13px] font-medium">{entry.item.label}</span>
                          </Link>
                        </div>
                      );
                    }

                    return (
                      <div key={entry.group.key} className="mb-5">
                        <div className="flex items-center gap-2 px-4 pt-2 pb-2">
                          {entry.group.icon && (
                            <span className="text-txt-3">{entry.group.icon}</span>
                          )}
                          <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-txt-3">
                            {entry.group.label}
                          </p>
                        </div>
                        <div className="grid grid-cols-3 gap-x-2 gap-y-2 px-4">
                          {entry.group.items.map((item) => {
                            const active = location.pathname === item.to;
                            return (
                              <Link
                                key={item.to}
                                to={item.to}
                                onClick={() => { setShowMoreSheet(false); onClose(); }}
                                className={`flex flex-col items-center gap-2 p-3 border transition-all active:scale-95 ${
                                  active
                                    ? "bg-primary-50 border-primary-300 text-primary-300"
                                    : "bg-ink-200 hover:bg-ink-300 border-border text-txt-2"
                                }`}
                              >
                                <span className={`flex items-center justify-center [&_svg]:w-9 [&_svg]:h-9 ${active ? "text-primary-300" : "text-txt-3"}`}>
                                  {item.icon}
                                </span>
                                <span className="font-mono text-[11px] font-medium text-center leading-tight">
                                  {item.label}
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};
