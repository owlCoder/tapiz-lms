// Slide-in drawer menu with navigation links for mobile viewports.
import { Fragment } from "react";
import { useLocation, Link } from "react-router-dom";
import { NavItem } from "../../../types/NavItem";
import { Icons } from "../../icons/LayoutIcons";
import { UserInitialsAvatar } from "../avatar/UserInitialsAvatar";
import { UserNavBarInfo } from "../../../types/UserNavBarInfo";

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
  if (!isOpen) return null;

  return (
    <div className="sm:hidden fixed inset-0 z-40" onClick={onClose}>
      {}
      <div className="absolute top-14 left-0 right-0 bottom-0 bg-black/20 backdrop-blur-sm" />
      <div id="mobileMenu"
        className="absolute top-14 right-0 bottom-0 w-64 bg-white shadow-xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
        style={{ animation: "var(--animate-slide-in-right)" }}
      >
        {}
        <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
          <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="md" />
          <div>
            <p className="text-sm font-medium text-gray-900">{user?.firstName} {user?.lastName}</p>
            <span className="shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-100 text-primary-600">{user?.role === "assistant" ? "Nastavno Osoblje" : "Student"}</span>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto py-2">
          {navItems.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Fragment key={item.to}>
                {item.sectionHeader && (
                  <div className="px-4 pt-4 pb-1">
                    <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 select-none">
                      {item.sectionHeader}
                    </p>
                  </div>
                )}
                <Link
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
              </Fragment>
            );
          })}
        </nav>

        {}
        <div className="border-t border-gray-100 p-3 space-y-1">
          <button
            onClick={() => {
              onClose();
              onSettingsClick();
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
          >
            <span className="">{Icons.gear}</span>
            Podešavanja
          </button>
          {onGuideClick && user?.role === "assistant" && (
            <button
              onClick={() => {
                onClose();
                onGuideClick();
              }}
              className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors"
            >
              <span className="">{Icons.info}</span>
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
