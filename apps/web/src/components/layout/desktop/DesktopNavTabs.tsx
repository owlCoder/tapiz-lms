// Horizontal tab navigation bar rendered below the header on desktop.
import { useLocation, Link } from "react-router-dom";
import { NavItem } from "../../../types/NavItem";

export const DesktopNavTabs = ({
  navItems,
  location,
  wide,
}: {
  navItems: NavItem[];
  location: ReturnType<typeof useLocation>;
  wide?: boolean;
}) => (
  <nav className="bg-white border-b border-gray-200 hidden sm:block">
    <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
      <div className="flex gap-0.5 py-1.5">
        {navItems.map((item, i) => {
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={[
                "group relative flex items-center gap-2 px-3 py-2 text-sm font-medium whitespace-nowrap",
                " transition-all duration-150",
                active
                  ? "bg-primary-50 text-primary-700"
                  : "text-gray-600 hover:bg-gray-50 hover:text-primary-700",
              ].join(" ")}
              style={{
                animation: "var(--animate-fade-in-down)",
                animationDelay: `${i * 40}ms`,
              }}
            >
              {/* left accent bar — visible on active item only */}
              {active && (
                <span className="absolute left-0 top-1 bottom-1 w-[3px] rounded-r-full bg-primary-600" />
              )}

              <span
                className={[
                  "transition-all duration-150",
                  active
                    ? "text-primary-700 scale-110"
                    : "text-gray-500 group-hover:text-primary-600 group-hover:scale-105",
                ].join(" ")}
              >
                {item.icon}
              </span>

              {item.label}

              {active && (
                <span className="ml-1 w-1.5 h-1.5 rounded-full bg-primary-600 shrink-0" />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  </nav>
);