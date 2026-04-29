// Main app shell — sidebar on desktop, drawer on mobile.
import { ReactNode, useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { LogoSection } from "./logo/LogoSection";
import { LogoMark } from "../icons";
import { MobileDrawerMenu } from "./mobile/MobileDrawerMenu";
import { MobileMenuButton } from "./mobile/MobileMenuButton";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react"
import { SettingsDialog } from "../ui/modals/SettingsDialog";
import { OnboardingWizard } from "../onboarding/OnboardingWizard";

import { STUDENT_NAV, ASSISTANT_NAV } from "../../config/navConfig";
import { Icons } from "../icons/LayoutIcons";
import { UserInitialsAvatar } from "./avatar/UserInitialsAvatar";
import { ONBOARDING_KEY } from "../../constants/OnboardingSteps";

export default function Layout({
  children,
  wide,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showSettings, setShowSettings] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(
    () => user?.role === "assistant" && localStorage.getItem(ONBOARDING_KEY) !== "true",
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const navItems = user?.role === "assistant" ? ASSISTANT_NAV : STUDENT_NAV;

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const handleScroll = useCallback(() => {
    setShowScrollTop(window.scrollY > 300);
  }, []);

  useEffect(() => {
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, [handleScroll]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const isStudent = user?.role === "student";

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SpeedInsights />
      <Analytics />
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}
      {showOnboarding && (
        <OnboardingWizard open={showOnboarding} onClose={() => setShowOnboarding(false)} />
      )}

      {/* Mobile header (unchanged) */}
      <header
        className="bg-white border-b border-gray-200 sticky top-0 z-30 sm:hidden"
        style={{ animation: "var(--animate-fade-in-down)" }}
      >
        <div className="mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <LogoSection />
            <div className="flex items-center gap-1.5">
              {isStudent && <NotificationBell className="px-3 py-2.5" />}
              <MobileMenuButton
                isOpen={mobileMenuOpen}
                onClick={() => setMobileMenuOpen((v) => !v)}
              />
            </div>
          </div>
        </div>
      </header>

      <MobileDrawerMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        user={user}
        navItems={navItems}
        location={location}
        onSettingsClick={() => setShowSettings(true)}
        onGuideClick={!isStudent ? () => setShowOnboarding(true) : undefined}
        onLogout={handleLogout}
      />

      {/* Desktop layout: sidebar + content */}
      <div className="hidden sm:flex flex-1 min-h-0">
        <aside
          className={`
            sticky top-0 h-screen flex flex-col shrink-0
            bg-white border-r border-gray-200
            transition-all duration-300 ease-in-out
            ${sidebarCollapsed ? "w-15" : "w-55"}
          `}
        >
          {/* Logo area */}
          <div className={`flex items-center h-14 border-b border-gray-100 px-3 ${sidebarCollapsed ? "justify-center" : "justify-between"}`}>
            {!sidebarCollapsed && <LogoSection />}
            {sidebarCollapsed && <LogoMark size={24} className="bg-primary-700! rounded-md" />}
          </div>

          {/* Navigation (unchanged) */}
          <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
            {navItems.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  title={sidebarCollapsed ? item.label : undefined}
                  className={[
                    "flex items-center rounded-lg px-2 py-2 text-sm font-medium",
                    "transition-all duration-150 group",
                    sidebarCollapsed ? "justify-center" : "gap-3",
                    active ? "text-primary-800" : "text-gray-600 hover:bg-gray-50 hover:text-primary-700",
                  ].join(" ")}
                  style={{
                    ...(active && !sidebarCollapsed ? {
                      background: "linear-gradient(90deg, var(--color-primary-100) 0%, var(--color-primary-50) 60%, transparent 100%)",
                      borderLeft: "3px solid var(--color-primary-600)",
                      paddingLeft: "calc(0.5rem - 3px)",
                      borderRadius: "4px !important",
                    } : {}),
                    ...(active && sidebarCollapsed ? {
                      background: "linear-gradient(135deg, var(--color-primary-100), var(--color-primary-50))",
                    } : {}),
                  }}
                >
                  <span className={[
                    "shrink-0 transition-all duration-150",
                    active ? "text-primary-700 scale-110 ml-1" : "text-gray-500 group-hover:text-primary-600 group-hover:scale-105",
                  ].join(" ")}>
                    {item.icon}
                  </span>
                  {!sidebarCollapsed && (
                    <span className="truncate leading-none">{item.label}</span>
                  )}
                  {!sidebarCollapsed && active && (
                    <span className="ml-auto w-1.5 h-1.5 rounded-full bg-primary-600 shrink-0" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Sidebar footer (unchanged from previous improved version) */}
          <div className="border-t border-gray-100 px-2 py-3 space-y-2">
            {!sidebarCollapsed ? (
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-gray-800 truncate">{user?.firstName} {user?.lastName}</p>
                    <span className="inline-flex items-center text-[10px] font-semibold px-1.5 py-0.5 rounded-md bg-primary-500 text-primary-50">
                      {user?.role === "assistant" ? "Nastavno osoblje" : "Student"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {isStudent && <NotificationBell className="px-1.5 py-1" />}
                  <button
                    onClick={handleLogout}
                    title="Odjava"
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    {Icons.logOut}
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <UserInitialsAvatar firstName={user?.firstName} lastName={user?.lastName} size="sm" />
                <div className="flex flex-col items-center gap-1.5 w-full">
                  {isStudent && <NotificationBell className="px-1.5 py-1" />}
                  <button
                    onClick={handleLogout}
                    title="Odjava"
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors w-full flex justify-center"
                  >
                    {Icons.logOut}
                  </button>
                </div>
              </div>
            )}

            {/* Settings button */}
            <button
              onClick={() => setShowSettings(true)}
              title="Podešavanja"
              className={`w-full flex items-center px-2 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-primary-700 rounded-lg transition-colors group ${sidebarCollapsed ? "justify-center" : "gap-2.5"}`}
            >
              <span className="shrink-0 transition-all duration-150 text-gray-500 group-hover:text-primary-600 group-hover:scale-105">
                {Icons.gear}
              </span>
              {!sidebarCollapsed && <span>Podešavanja</span>}
            </button>

            {/* Guide button — assistants only */}
            {!isStudent && (
              <button
                onClick={() => setShowOnboarding(true)}
                title="Vodič"
                className={`w-full flex items-center px-2 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 hover:text-primary-700 rounded-lg transition-colors group ${sidebarCollapsed ? "justify-center" : "gap-2.5"}`}
              >
                <span className="shrink-0 transition-all duration-150 text-gray-500 group-hover:text-primary-600 group-hover:scale-105">
                  {Icons.info}
                </span>
                {!sidebarCollapsed && <span>Vodič</span>}
              </button>
            )}

            {/* Collapse toggle */}
            <button
              onClick={() => setSidebarCollapsed((v) => !v)}
              className={`w-full flex items-center px-2 py-2 text-xs font-medium text-gray-400 hover:bg-gray-50 hover:text-primary-700 rounded-lg transition-colors group ${sidebarCollapsed ? "justify-center" : "gap-2.5"}`}
              title={sidebarCollapsed ? "Proširi meni" : "Skupi meni"}
            >
              <span className="shrink-0 transition-all duration-150 text-gray-500 group-hover:text-primary-600 group-hover:scale-105">
                <svg
                  className={`w-4 h-4 transition-transform duration-300 ${sidebarCollapsed ? "rotate-180" : ""}`}
                  fill="none" stroke="currentColor" viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 19l-7-7 7-7m8 14l-7-7 7-7" />
                </svg>
              </span>
              {!sidebarCollapsed && <span>Skupi</span>}
            </button>
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 overflow-y-auto">
          <div
            className={`${wide ? "max-w-screen-2xl" : "max-w-5xl"} mx-auto w-full px-6 py-6`}
            style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}
          >
            {children}
          </div>
        </main>
      </div>

      {/* Mobile main content */}
      <main className="sm:hidden flex-1 px-4 py-6">
        <div style={{ animation: "var(--animate-fade-in-up)", animationDelay: "60ms" }}>
          {children}
        </div>
      </main>

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="fixed bottom-6 right-6 p-2 bg-white text-gray-700 rounded-full shadow-md hover:bg-gray-100 hover:text-gray-900 transition-all z-50 focus:outline-none focus:ring-2 focus:ring-gray-300 border border-gray-200"
          aria-label="Back to top"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      )}
    </div>
  );
}