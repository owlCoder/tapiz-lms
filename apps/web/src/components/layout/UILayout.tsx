// Main app shell with sticky header, desktop nav tabs, mobile drawer, and back-to-top button.
import { ReactNode, useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
import { DesktopActionButtons } from "./desktop/DesktopActionButtons";
import { DesktopNavTabs } from "./desktop/DesktopNavTabs";
import { DesktopUserInfo } from "./desktop/DesktopUserInfo";
import { LogoSection } from "./logo/LogoSection";
import { MobileDrawerMenu } from "./mobile/MobileDrawerMenu";
import { MobileMenuButton } from "./mobile/MobileMenuButton";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { SettingsDialog } from "../ui/modals/SettingsDialog";

import { STUDENT_NAV, ASSISTANT_NAV } from "../../config/navConfig";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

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

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {}
      <SpeedInsights />
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}

      <header
        className="bg-white border-b border-gray-200 sticky top-0 z-30"
        style={{ animation: "var(--animate-fade-in-down)" }}
      >
        <div className={`${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto px-4`}>
          <div className="flex items-center justify-between h-14">
            <LogoSection role={user?.role} />
            <div className="flex items-center gap-1.5">
              <DesktopUserInfo user={user} />
              {user?.role === "student" && <NotificationBell />}
              <DesktopActionButtons
                onSettingsClick={() => setShowSettings(true)}
                onLogout={handleLogout}
              />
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
        onLogout={handleLogout}
      />

      <DesktopNavTabs navItems={navItems} location={location} wide={wide} />

      <main
        className={`flex-1 ${wide ? "max-w-screen-2xl" : "max-w-6xl"} mx-auto w-full px-4 py-6`}
      >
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
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M5 10l7-7m0 0l7 7m-7-7v18"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
