import { ReactNode, useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { NotificationBell } from "./ui/NotificationBell";
import { SettingsDialog } from "./ui/SettingsDialog";
import { Icons } from "./icons/LayoutIcons";
import { useTheme } from "../hooks/useTheme";

interface NavItem { label: string; to: string; icon: ReactNode; }

export default function Layout({ children, wide }: { children: ReactNode; wide?: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showSettings, setShowSettings] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const studentNav: NavItem[] = [
    { label: "Pregled",         to: "/dashboard",        icon: Icons.home   },
    { label: "Moji poeni",      to: "/dashboard/grades", icon: Icons.grades },
    { label: "Skeniraj QR kod", to: "/dashboard/scan",   icon: Icons.scan   },
  ];
  const assistantNav: NavItem[] = [
    { label: "Studenti",   to: "/assistant",              icon: Icons.users       },
    { label: "Predmeti",   to: "/assistant/subjects",     icon: Icons.book        },
    { label: "Termini",    to: "/assistant/sessions",     icon: Icons.calendar    },
    { label: "Prisustva",  to: "/assistant/attendances",  icon: Icons.checkSquare },
    { label: "Statistike", to: "/assistant/stats",        icon: Icons.barChart    },
    { label: "Tabele",      to: "/assistant/score-sheets", icon: Icons.table       },
    { label: "Izveštaji",  to: "/assistant/reports",      icon: Icons.report      },
    { label: "Forme",      to: "/assistant/forms",        icon: Icons.formIcon    },
    { label: "QR Kod",     to: "/assistant/qr",           icon: Icons.qrCode      },
  ];

  const navItems = user?.role === "assistant" ? assistantNav : studentNav;
  const handleLogout = () => { logout(); navigate("/login"); };
  const { theme } = useTheme();

  const headerBtnBase = [
    "inline-flex items-center gap-1.5",
    "text-sm font-medium px-3 py-1.5 rounded-lg",
    "transition-all duration-150 active:scale-95",
  ].join(" ");

  // Get user initials
  const getUserInitials = () => {
    const firstNameInitial = user?.firstName?.charAt(0) || "";
    const lastNameInitial = user?.lastName?.charAt(0) || "";
    return `${firstNameInitial}${lastNameInitial}`.toUpperCase();
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}

      {/* ── Top header ── */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-30" style={{ animation: "var(--animate-fade-in-down)" }}>
        <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
          <div className="flex items-center justify-between h-14">

            {/* Logo */}
            <div className="flex items-center gap-2.5">
              <div className="w-7 h-7 bg-primary-700 rounded-lg flex items-center justify-center text-white transition-transform hover:scale-110 cursor-default">
                {Icons.clipboard} 
              </div>
              {/* BETA TAG */}
              <sup className="font-semibold text-primary-700">BETA</sup>
              <span className="font-semibold text-gray-900 hidden sm:block text-sm tracking-tight">Evidentiraj</span>
              <span className={`shrink-0 inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${theme === "dark" ? "bg-primary-500" : "bg-primary-300"} text-primary-700`}> 
                {user?.role === "assistant" ? "Nastavno Osoblje" : "Student"}
              </span>
            </div>

           {/* Right side actions */}
          <div className="flex items-center gap-1.5">
            <div className="hidden sm:flex items-center gap-1.5 text-sm text-gray-500 px-2 select-none">
              {/* Avatar with initials instead of SVG icon */}
              <div className="w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center text-white font-medium text-xs">
                {getUserInitials()}
              </div>
              <span className="text-gray-600 font-medium">{user?.firstName} {user?.lastName}</span>
            </div>

            {user?.role === "student" && <NotificationBell />}

            {/* Desktop dugmad - vidljiva samo na većim ekranima */}
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                onClick={() => setShowSettings(true)}
                title="Podešavanja"
               className={` ${headerBtnBase} flex text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors`}>
                {Icons.gear}
                <span>Podešavanja</span>
              </button>

              <button onClick={handleLogout} title="Odjava"
                className={`${headerBtnBase} text-gray-500 hover:text-red-600 hover:bg-red-50 border border-transparent`}>
                {Icons.logOut}
                <span>Odjava</span>
              </button>
            </div>

            {/* Mobile hamburger - samo meni ikonica */}
            <button
              onClick={() => setMobileMenuOpen(v => !v)}
              className="sm:hidden inline-flex items-center justify-center w-9 h-9 rounded-lg text-gray-500 hover:bg-gray-100 transition-colors"
              aria-label="Meni"
            >
              {mobileMenuOpen ? (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2 2l14 14M16 2L2 16" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
              ) : (
                <svg width="18" height="18" viewBox="0 0 18 18" fill="none"><path d="M2 4h14M2 9h14M2 14h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/></svg>
              )}
            </button>
          </div>
          </div>
        </div>
      </header>

      {/* ── Mobile drawer menu ── */}
      {mobileMenuOpen && (
        <div className="sm:hidden fixed inset-0 z-40" onClick={() => setMobileMenuOpen(false)}>
          <div className="absolute inset-0 bg-black/20" />
          <div
            className="absolute top-14 right-0 bottom-0 w-64 bg-white shadow-xl flex flex-col"
            onClick={e => e.stopPropagation()}
            style={{ animation: "var(--animate-slide-in-right)" }}
          >
            {/* User info with avatar */}
            <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-3">
              <div className="w-10 h-10 bg-primary-600 rounded-full flex items-center justify-center text-white font-medium text-sm">
                {getUserInitials()}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900">{user?.firstName} {user?.lastName}</p>
                <p className="text-xs text-gray-400">{user?.role === "assistant" ? "Asistent" : "Student"}</p>
              </div>
            </div>

            {/* Nav items */}
            <nav className="flex-1 overflow-y-auto py-2">
              {navItems.map((item) => {
                const active = location.pathname === item.to;
                return (
                  <Link
                    key={item.to}
                    to={item.to}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-4 py-3 text-sm font-medium transition-colors ${active ? "text-primary-700 bg-primary-50" : "text-gray-600 hover:text-primary-700 hover:bg-gray-50"}`}
                  >
                    <span className={active ? "text-primary-700" : "text-gray-400"}>{item.icon}</span>
                    {item.label}
                    {active && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-700" />}
                  </Link>
                );
              })}
            </nav>

            {/* Bottom actions */}
            <div className="border-t border-gray-100 p-3 space-y-1">
              <button onClick={() => { setMobileMenuOpen(false); setShowSettings(true); }}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-50 rounded-lg transition-colors">
                <span className="text-primary-700">{Icons.gear}</span>
                Podešavanja
              </button>
              <button onClick={handleLogout}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors">
                {Icons.logOut}
                Odjava
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Navigation tabs (desktop only) ── */}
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
                    "transition-all duration-150",
                    active
                      ? "border-primary-700 text-primary-700"
                      : "border-transparent text-gray-500 hover:text-primary-700 hover:border-primary-300",
                  ].join(" ")}
                  style={{ animation: "var(--animate-fade-in-down)", animationDelay: `${i * 40}ms` }}
                >
                  <span className={["transition-all duration-150", active ? "text-primary-700 scale-110" : "text-gray-400 group-hover:text-primary-600 group-hover:scale-105"].join(" ")}>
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