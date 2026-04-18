// Horizontal tab navigation bar rendered below the header on desktop.
import { useLocation, Link } from "react-router-dom";
import { NavItem } from "../../../types/NavItem";

export const DesktopNavTabs = ({ navItems, location, wide }: { navItems: NavItem[]; location: ReturnType<typeof useLocation>; wide?: boolean }) => (
  <nav className="bg-white border-b border-gray-200 hidden sm:block">
    <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
      <div className="flex gap-0.5">
        {navItems.map((item, i) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={[
                "group flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap",
                "border-b-2 rounded-t-lg mx-0.5",
                "transition-all duration-150 animate-fade-in-down",
                active
                  ? "border-primary-700 text-primary-700"
                  : "border-transparent text-gray-600 hover:text-primary-700 hover:border-primary-300",
              ].join(" ")}
              style={{ animationDelay: `${i * 40}ms` }}
            >
              <span
                className={[
                  "transition-all duration-150",
                  active
                    ? "text-primary-700 scale-110"
                    : "text-gray-700 group-hover:text-primary-600 group-hover:scale-105",
                ].join(" ")}
              >
                {item.icon}
              </span>
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  </nav>
);
