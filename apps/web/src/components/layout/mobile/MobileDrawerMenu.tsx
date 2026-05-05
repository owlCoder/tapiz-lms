// Slide-in drawer menu with navigation links for mobile viewports.
import { useState, type ReactNode } from "react";
import { useLocation, Link } from "react-router-dom";
import { NavItem } from "../../../types/NavItem";
import { Icons } from "../../icons/LayoutIcons";
import { ChevronDown } from "../../icons";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import { UserNavBarInfo } from "../../../types/UserNavBarInfo";

interface NavSection {
  key?: string;
  header?: string;
  icon?: ReactNode;
  items: NavItem[];
}

function buildSections(items: NavItem[]): NavSection[] {
  const sections: NavSection[] = [];
  let current: NavSection = { items: [] };

  for (const item of items) {
    if (item.sectionKey) {
      if (current.items.length > 0) sections.push(current);
      current = { key: item.sectionKey, header: item.sectionHeader, icon: item.sectionIcon, items: [item] };
    } else {
      current.items.push(item);
    }
  }
  if (current.items.length > 0) sections.push(current);
  return sections;
}

function loadSectionState(): Record<string, boolean> {
  try {
    return JSON.parse(localStorage.getItem("nav-sections-collapsed") || "{}");
  } catch {
    return {};
  }
}

export const MobileDrawerMenu = ({
  isOpen,
  onClose,
  user,
  navItems,
  location,
  onSettingsClick,
  onGuideClick,
  onLogout,
}: {
  isOpen: boolean;
  onClose: () => void;
  user: UserNavBarInfo | null;
  navItems: NavItem[];
  location: ReturnType<typeof useLocation>;
  onSettingsClick: () => void;
  onGuideClick?: () => void;
  onLogout: () => void;
}) => {
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>(loadSectionState);

  const toggleSection = (key: string) => {
    setCollapsedSections((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      localStorage.setItem("nav-sections-collapsed", JSON.stringify(next));
      return next;
    });
  };

  if (!isOpen) return null;

  const sections = buildSections(navItems);

  return (
    <div className="sm:hidden fixed inset-0 z-40" onClick={onClose}>
      <div className="absolute top-14 left-0 right-0 bottom-0 bg-black/20 backdrop-blur-sm" />
      <div id="mobileMenu"
        className="absolute top-14 right-0 bottom-0 w-64 bg-white shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "var(--animate-slide-in-right)" }}
      >
        {/* User info */}
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
          <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="md" />
          <div>
            <p className="text-sm font-medium text-gray-900">{user?.firstName} {user?.lastName}</p>
            <span className="shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-100 text-primary-600">
              {user?.role === "assistant" ? "Nastavno Osoblje" : "Student"}
            </span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {sections.map((section, si) => {
            const isSectionCollapsed = !!section.key && !!collapsedSections[section.key];

            return (
              <div key={section.key ?? `root-${si}`}>
                {section.header && (
                  <div className="flex items-center justify-between px-4 pt-4 pb-1 group/section">
                    <div className="flex items-center gap-1.5">
                      {section.icon && <span className="text-gray-400">{section.icon}</span>}
                      <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 select-none">
                        {section.header}
                      </p>
                    </div>
                    {section.key && (
                      <button
                        onClick={() => toggleSection(section.key!)}
                        className="p-0.5 rounded text-gray-300 hover:text-gray-500 hover:bg-gray-100 transition-all"
                        title={isSectionCollapsed ? "Proširi" : "Skupi"}
                      >
                        <ChevronDown
                          size={12}
                          className={`transition-transform duration-200 ${isSectionCollapsed ? "-rotate-90" : ""}`}
                        />
                      </button>
                    )}
                  </div>
                )}

                {!isSectionCollapsed && section.items.map((item) => {
                  const active = location.pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={onClose}
                      className={`flex items-center gap-3 px-4 py-2.5 text-sm font-medium transition-all duration-150 relative overflow-hidden ${
                        active
                          ? "text-primary-800"
                          : "text-gray-700 hover:text-primary-700 hover:bg-gray-50"
                      }`}
                      style={active ? {
                        background: "linear-gradient(90deg, var(--color-primary-100) 0%, var(--color-primary-50) 60%, transparent 100%)",
                        borderLeft: "3px solid var(--color-primary-600)",
                      } : {}}
                    >
                      <span className={active ? "text-primary-700" : ""}>{item.icon}</span>
                      {item.label}
                      {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-600" />}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        {/* Footer actions */}
        <div className="border-t border-gray-100 p-3 space-y-1">
          <button
            onClick={() => { onClose(); onSettingsClick(); }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <span>{Icons.gear}</span>
            Podešavanja
          </button>
          {onGuideClick && user?.role === "assistant" && (
            <button
              onClick={() => { onClose(); onGuideClick(); }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <span>{Icons.info}</span>
              eUputstvo
            </button>
          )}
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors"
          >
            {Icons.logOut}
            Odjava
          </button>
        </div>
      </div>
    </div>
  );
};
