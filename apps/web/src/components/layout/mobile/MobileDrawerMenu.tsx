import { useState } from "react";
import { useLocation, Link } from "react-router-dom";
import { NavItem } from "../../../types/NavItem";
import { Icons } from "../../icons/LayoutIcons";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import { UserNavBarInfo } from "../../../types/UserNavBarInfo";
import { User } from "../../icons";
import { useTheme } from "../../../hooks/useTheme";

interface NavSection {
  key?: string;
  header?: string;
  icon?: React.ReactNode;
  items: NavItem[];
}

function buildSections(items: NavItem[]): NavSection[] {
  const sections: NavSection[] = [];
  let current: NavSection = { items: [] };

  for (const item of items) {
    if (item.sectionKey) {
      if (current.items.length > 0) sections.push(current);
      current = {
        key: item.sectionKey,
        header: item.sectionHeader,
        icon: item.sectionIcon,
        items: [item],
      };
    } else {
      current.items.push(item);
    }
  }
  if (current.items.length > 0) sections.push(current);
  return sections;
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
  navItems: NavItem[];
  location: ReturnType<typeof useLocation>;
  onSettingsClick: () => void;
  onGuideClick?: () => void;
  onLogout: () => void;
}) => {
  const [showMoreSheet, setShowMoreSheet] = useState(false);
  const { theme, setTheme } = useTheme();

  const primaryItems = navItems.slice(0, 4);
  const extraItems = navItems.slice(4);
  const extraSections = buildSections(extraItems);

  if (navItems.length === 0) return null;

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
            <span className="text-[11px] font-medium">Više</span>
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
            className="mobile-drawer-sheet absolute bottom-0 left-0 right-0 bg-black/30 backdrop-blur-xl rounded-t-2xl shadow-2xl flex flex-col pb-safe animate-[slide-up_0.25s_cubic-bezier(0.2,0.9,0.4,1.1)] max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-y-auto py-2">
              <div className="px-4 py-3 flex items-center gap-3 border-b border-gray-200 mb-2">
                <UserInitialsAvatar
                  firstName={user?.firstName}
                  lastName={user?.lastName}
                  size="lg"
                />
                <div>
                  <p className="text-base font-semibold text-gray-900">
                    {user?.firstName} {user?.lastName}
                  </p>
                  <span className="inline-flex items-center text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary-100 text-primary-700">
                    {user?.role === "assistant" ? "Nastavno osoblje" : "Student"}
                  </span>
                </div>
              </div>

              <div className="mb-4">
                <div className="flex items-center gap-1.5 px-4 pt-4 pb-2">
                  <User className="text-gray-600 text-base" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-600">
                    Nalog
                  </p>
                </div>
                <div className="grid grid-cols-3 gap-4 px-4">
                  <button
                    onClick={() => {
                      setShowMoreSheet(false);
                      onSettingsClick();
                    }}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary-900/5 hover:bg-primary-900/15 shadow-sm border border-gray-200 text-gray-700 active:scale-95 transition-all"
                  >
                    <span className="flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8 text-gray-600">
                      {Icons.gear}
                    </span>
                    <span className="text-sm font-medium text-center">
                      Podešavanja
                    </span>
                  </button>
                  <button
                    onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary-900/5 hover:bg-primary-900/15 shadow-sm border border-gray-200 text-gray-700 active:scale-95 transition-all"
                  >
                    <span className="flex items-center justify-center text-gray-600">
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
                    <span className="text-sm font-medium text-center">
                      {theme === "dark" ? "Svetla" : "Tamna"}
                    </span>
                  </button>
                  {onGuideClick && user?.role === "assistant" && (
                    <button
                      onClick={() => {
                        setShowMoreSheet(false);
                        onGuideClick();
                      }}
                      className="flex flex-col items-center gap-2 p-3 rounded-xl bg-primary-900/5 hover:bg-primary-900/15 shadow-sm border border-gray-200 text-gray-700 active:scale-95 transition-all"
                    >
                      <span className="flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8 text-gray-600">
                        {Icons.info}
                      </span>
                      <span className="text-sm font-medium text-center">
                        eUputstvo
                      </span>
                    </button>
                  )}
                  <button
                    onClick={() => {
                      setShowMoreSheet(false);
                      onLogout();
                    }}
                    className="flex flex-col items-center gap-2 p-3 rounded-xl bg-red-50 hover:bg-red-100 shadow-sm border border-red-100 text-red-800 active:scale-95 transition-all"
                  >
                    <span className="flex items-center justify-center [&_svg]:w-8 [&_svg]:h-8 text-red-800">
                      {Icons.logOut}
                    </span>
                    <span className="text-sm font-medium text-center">
                      Odjava
                    </span>
                  </button>
                </div>
              </div>

              {extraSections.length > 0 && (
                <div className="mt-2 border-t border-primary-100 pt-4">
                  {extraSections.map((section, idx) => (
                    <div
                      key={section.key ?? `section-${idx}`}
                      className="mb-5"
                    >
                      {section.header && (
                        <div className="flex items-center gap-2 px-4 pt-4 pb-2">
                          {section.icon && (
                            <span className="text-gray-500 text-base">
                              {section.icon}
                            </span>
                          )}
                          <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                            {section.header}
                          </p>
                        </div>
                      )}
                      <div className="grid grid-cols-3 gap-x-2 gap-y-2 px-4">
                        {section.items.map((item) => {
                          const active = location.pathname === item.to;
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              onClick={() => {
                                setShowMoreSheet(false);
                                onClose();
                              }}
                              className={`flex flex-col items-center gap-2 p-3 rounded-xl transition-all ${
                                active
                                  ? "bg-primary-100 text-primary-700 border border-primary-200"
                                  : "bg-primary-900/5 hover:bg-primary-900/15 shadow-sm border border-gray-200 text-gray-700 active:scale-95"
                              }`}
                            >
                              <span
                                className={`flex items-center justify-center [&_svg]:w-9 [&_svg]:h-9 ${
                                  active ? "text-primary-600" : "text-gray-500"
                                }`}
                              >
                                {item.icon}
                              </span>
                              <span className="text-sm font-medium text-center leading-tight">
                                {item.label}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
};