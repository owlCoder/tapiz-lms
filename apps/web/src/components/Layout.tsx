import { ReactNode, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { NotificationBell } from "./ui/NotificationBell";
import { SettingsDialog } from "./ui/SettingsDialog";
import { Icons } from "./icons/LayoutIcons";

interface NavItem { label: string; to: string; icon: ReactNode; }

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

  // Shared header button style — uses the same blue from Settings accent
  const headerBtnBase = [
    "inline-flex items-center gap-1.5",
    "text-sm font-medium px-3 py-1.5 rounded-lg",
    "transition-all duration-150 active:scale-95",
  ].join(" ");

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}

      {/* ── Top header ── */}
      <header
        className="bg-white border-b border-gray-200 sticky top-0 z-30"
        style={{ animation: "var(--animate-fade-in-down)" }}
      >
        <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
          <div className="flex items-center justify-between h-14">

            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-primary-700 rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110 cursor-default">
                {Icons.clipboard}
              </div>
              <span className="font-semibold text-gray-900 hidden sm:block text-sm tracking-tight">
                Evidentiraj
              </span>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ml-0.5 ${
                user?.role === "assistant"
                  ? "bg-primary-700 text-white"
                  : "bg-primary-50 text-primary-700"
              }`}>
                {user?.role === "assistant" ? "Asistent" : "Student"}
              </span>
            </div>

            {/* Right side actions */}
            <div className="flex items-center gap-1.5">
              {/* User name — non-interactive display */}
              <div className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 px-2 select-none">
                <span className="text-gray-300">{Icons.user}</span>
                <span className="text-gray-600 font-medium">{user?.firstName} {user?.lastName}</span>
              </div>

              {/* Notification bell — students only */}
              {user?.role === "student" && <NotificationBell />}

              {/* Settings */}
              <button
                onClick={() => setShowSettings(true)}
                title="Podešavanja"
                className={`${headerBtnBase} text-gray-500 hover:text-primary-700 hover:bg-primary-50 border border-transparent hover:border-primary-200`}
              >
                <span className="text-gray-400 transition-colors">
                  {Icons.gear}
                </span>
                <span className="hidden sm:inline">Podešavanja</span>
              </button>

              {/* Logout */}
              <button
                onClick={handleLogout}
                title="Odjava"
                className={`${headerBtnBase} text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200`}
              >
                {Icons.logOut}
                <span className="hidden sm:inline">Odjava</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* ── Navigation tabs ── */}
      <nav className="bg-white border-b border-gray-200 overflow-x-auto">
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
                    "transition-all duration-150",
                    active
                      ? "border-primary-700 text-primary-700 "
                      : "border-transparent text-gray-500 hover:text-primary-700 hover:border-primary-300",
                  ].join(" ")}
                  style={{ animation: "var(--animate-fade-in-down)", animationDelay: `${i * 40}ms` }}
                >
                  <span className={[
                    "transition-all duration-150",
                    active
                      ? "text-primary-700 scale-110"
                      : "text-gray-400 group-hover:text-primary-600 group-hover:scale-105",
                  ].join(" ")}>
                    {item.icon}
                  </span>
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      </nav>

      {/* ── Page content ── */}
      <main className={`flex-1 ${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto w-full px-4 py-6`}>
        <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
          {children}
        </div>
      </main>
    </div>
  );
}
