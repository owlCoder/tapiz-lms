import { useNamespace } from '../../../i18n/useNamespace';
// Main app shell — sidebar on desktop, drawer on mobile.
import { ReactNode, Suspense, lazy, useState, useEffect, useRef } from "react";
import { CommandPalette } from "../../../features/search";
import { useCommandPalette } from "../../../features/search";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../features/auth";
import { LogoSection } from "./logo/LogoSection";
import { MobileDrawerMenu } from "./mobile/MobileDrawerMenu";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { SpeedInsights } from "@vercel/speed-insights/react";
import { Analytics } from "@vercel/analytics/react";
import { DesktopSidebar } from "./DesktopSidebar";
import { PageSearchBar } from "./PageSearchBar";
import { getStudentNav, getAssistantNav, getSuperAdminNav, getFacultyManagerNav } from "../../../config/navConfig";
import type { NavEntry } from "../../../types/NavItem";

const AdminGuide = lazy(() =>
  import("../../../features/onboarding/components/AdminGuide").then((m) => ({ default: m.AdminGuide }))
);
const FMGuide = lazy(() =>
  import("../../../features/onboarding/components/FMGuide").then((m) => ({ default: m.FMGuide }))
);
const InstitutionSetupDialog = lazy(() =>
  import("../../../features/auth/components/InstitutionSetupDialog").then((m) => ({ default: m.InstitutionSetupDialog }))
);

export default function Layout({
  children,
  wide,
}: {
  children: ReactNode;
  wide?: boolean;
}) {
  const { user, logout } = useAuth();
  const { t } = useNamespace('common');
  const navigate = useNavigate();
  const location = useLocation();

  useCommandPalette();

  const [showSettings, setShowSettings] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("sidebar-collapsed") === "true"
  );

  const rawNavItems: NavEntry[] =
    user?.role === "super_admin" ? getSuperAdminNav(t) :
    user?.role === "faculty_manager" ? getFacultyManagerNav(t) :
    user?.role === "assistant" ? getAssistantNav(t) :
    getStudentNav(t);

  const navItems = rawNavItems;
  const isStudent = user?.role === "student";
  const isSuperAdmin = user?.role === "super_admin";
  const isFacultyManager = user?.role === "faculty_manager";
  const isAssistant = user?.role === "assistant";
  const needsInstitutionSetup =
    (isAssistant || isStudent) &&
    (!user?.universityId || !user?.facultyId);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);


  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <SpeedInsights />
      <Analytics />

      {/* Mobile header */}
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white animate-fade-in-down sm:hidden">
        <div className="mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <LogoSection />
            <div className="flex items-center gap-1.5">
              {isStudent && <NotificationBell className="px-3 py-2.5" />}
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
        <DesktopSidebar
          user={user}
          navItems={navItems}
          collapsed={sidebarCollapsed}
          isStudent={isStudent}
          showSettings={showSettings}
          showOnboarding={!isSuperAdmin && !isFacultyManager && showOnboarding}
          onToggleCollapse={() => setSidebarCollapsed((v) => {
            localStorage.setItem("sidebar-collapsed", String(!v));
            return !v;
          })}
          onSettingsOpen={() => setShowSettings(true)}
          onSettingsClose={() => setShowSettings(false)}
          onOnboardingClose={() => setShowOnboarding(false)}
          onGuideOpen={() => setShowOnboarding(true)}
          onLogout={handleLogout}
        />
        <Suspense fallback={null}>
          {isSuperAdmin && <AdminGuide open={showOnboarding} onClose={() => setShowOnboarding(false)} />}
          {isFacultyManager && <FMGuide open={showOnboarding} onClose={() => setShowOnboarding(false)} />}
        </Suspense>

        {/* Main content */}
        <main ref={mainRef} data-back-to-top-scroll-root className="flex-1 min-w-0 overflow-y-auto">
          <div className={`${wide ? "max-w-screen-2xl" : "max-w-5xl"} mx-auto w-full px-6`}>
            <PageSearchBar />
            <div
              key={location.pathname}
              className="pb-6 animate-fade-in-up [animation-delay:60ms]"
            >
              {children}
            </div>
          </div>
        </main>
      </div>

      {/* Mobile main content */}
      <main data-back-to-top-scroll-root className="sm:hidden flex-1 pb-24">
        <PageSearchBar />
        <div key={location.pathname} className="px-4 pt-4 animate-fade-in-up [animation-delay:60ms]">
          {children}
        </div>
      </main>

      <Suspense fallback={null}>
        {needsInstitutionSetup && (
          <InstitutionSetupDialog isAssistant={isAssistant} onDone={() => {}} />
        )}
      </Suspense>

      <CommandPalette navItems={navItems} />

    </div>
  );
}
