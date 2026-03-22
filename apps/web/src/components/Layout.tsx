import { ReactNode, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { NotificationBell } from "./ui/NotificationBell";
import { SettingsDialog } from "./ui/SettingsDialog";
import { Icons } from "./icons/LayoutIcons";

interface NavItem { label: string; to: string; icon: ReactNode; }

// Gear / settings icon
const GearIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
  </svg>
);

export default function Layout({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showSettings, setShowSettings] = useState(false);

  const studentNav: NavItem[] = [
    { label: "Pregled",         to: "/dashboard",       icon: Icons.home },
    { label: "Skeniraj QR kod", to: "/dashboard/scan",  icon: Icons.scan },
  ];
  const assistantNav: NavItem[] = [
    { label: "Studenti",   to: "/assistant",              icon: Icons.users       },
    { label: "Predmeti",   to: "/assistant/subjects",     icon: Icons.book        },
    { label: "Termini",    to: "/assistant/sessions",     icon: Icons.calendar    },
    { label: "Prisustva",  to: "/assistant/attendances",  icon: Icons.checkSquare },
    { label: "Statistike", to: "/assistant/stats",        icon: Icons.barChart    },
    { label: "Poeni",      to: "/assistant/score-sheets", icon: Icons.table       },
    { label: "Izveštaji",  to: "/assistant/reports",      icon: Icons.report      },
    { label: "QR Kod",     to: "/assistant/qr",           icon: Icons.qrCode      },
  ];

  const navItems = user?.role === "assistant" ? assistantNav : studentNav;
  const handleLogout = () => { logout(); navigate("/login"); };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}

      <header
        className="bg-white border-b border-gray-200 sticky top-0 z-30"
        style={{ animation: "var(--animate-fade-in-down)" }}
      >
        <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
          <div className="flex items-center justify-between h-14">
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-primary-700 rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110">
                {Icons.clipboard}
              </div>
              <span className="font-semibold text-gray-900 hidden sm:block text-sm tracking-tight">
                Evidentiraj
              </span>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ml-0.5 ${
                  user?.role === "assistant"
                    ? "bg-primary-700 text-white"
                    : "bg-primary-50 text-primary-700"
                }`}
              >
                {user?.role === "assistant" ? "Asistent" : "Student"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 text-sm text-gray-500 hidden sm:flex">
                <span className="text-gray-300">{Icons.user}</span>
                <span>{user?.firstName} {user?.lastName}</span>
              </div>
              {user?.role === "student" && <NotificationBell />}
              {/* Settings gear icon */}
              <button
                onClick={() => setShowSettings(true)}
                title="Podešavanja"
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-primary-700 font-medium px-3 py-1.5 rounded-lg hover:bg-primary-50 transition-all duration-150 active:scale-95"
              >
                <GearIcon />
                <span className="hidden sm:inline">Podešavanja</span>
              </button>
              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 font-medium px-3 py-1.5 rounded-lg hover:bg-gray-100 transition-all duration-150 active:scale-95"
              >
                {Icons.logOut}
                <span className="hidden sm:inline">Odjava</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      <nav className="bg-white border-b border-gray-200 overflow-x-auto">
        <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
          <div className="flex gap-0.5">
            {navItems.map((item, i) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium whitespace-nowrap border-b-2 transition-all duration-150 ${
                    active
                      ? "border-primary-700 text-primary-700"
                      : "border-transparent text-gray-500 hover:text-gray-800 hover:border-gray-300"
                  }`}
                  style={{ animation: "var(--animate-fade-in-down)", animationDelay: `${i * 40}ms` }}
                >
                  <span className={`transition-transform duration-150 ${active ? "text-primary-700 scale-110" : "text-gray-400"}`}>
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      <main className={`flex-1 ${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto w-full px-4 py-6`}>
        <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
          {children}
        </div>
      </main>
    </div>
  );
}
