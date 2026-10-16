import { useNamespace } from '../../../i18n/useNamespace';
// Main app shell - sidebar on desktop, drawer on mobile.
import { ReactNode, Suspense, lazy, useState, useEffect, useCallback, useRef } from "react";
import { CommandPalette } from "../../../features/search";
import { useCommandPalette } from "../../../features/search";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { IdleLockGuard } from "../../../features/auth";
import { keepTokenFreshForUnload } from "@tapizlabs/sdk/auth";
import { useApplySkin } from "../../hooks/useApplySkin";
import { LogoSection } from "./logo/LogoSection";
import { MobileDrawerMenu } from "./mobile/MobileDrawerMenu";
import { NotificationBell } from "../ui/feedback/NotificationBell";
import { DesktopSidebar } from "./DesktopSidebar";
import { PageSearchBar } from "./PageSearchBar";
import { MobileSearchButton } from "./MobileSearchButton";
import { getStudentNav, getAssistantNav, getSuperAdminNav, getFacultyManagerNav } from "../../../config/navConfig";
import type { NavEntry } from "../../../types/NavItem";
import { assistantRoutes } from "../../../app/routing/routeCatalog";

const AdminGuide = lazy(() =>
  import("../../../features/onboarding/components/AdminGuide").then((m) => ({ default: m.AdminGuide }))
);
const FMGuide = lazy(() =>
  import("../../../features/onboarding/components/FMGuide").then((m) => ({ default: m.FMGuide }))
);
const InstitutionSetupDialog = lazy(() =>
  import("../../../features/auth/components/InstitutionSetupDialog").then((m) => ({ default: m.InstitutionSetupDialog }))
);
const WhatsNewModal = lazy(() =>
  import("../../../features/whats-new").then((m) => ({ default: m.WhatsNewModal }))
);
const AppearanceDialog = lazy(() =>
  import("../ui/modals/AppearanceDialog").then((m) => ({ default: m.AppearanceDialog }))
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
  useApplySkin();

  const [showAppearance, setShowAppearance] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [whatsNewOpenCount, setWhatsNewOpenCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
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
  const settingsPath =
    user?.role === "super_admin" ? "/settings" :
    user?.role === "faculty_manager" ? "/settings" :
    user?.role === "assistant" ? assistantRoutes.settings :
    "/dashboard/settings";
  const isSettingsRoute = location.pathname.endsWith("/settings");
  const needsInstitutionSetup =
    (isAssistant || isStudent) &&
    (!user?.universityId || !user?.facultyId);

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

  useEffect(() => {
    const openGuide = () => setShowOnboarding(true);
    window.addEventListener("tapiz:open-guide", openGuide);
    return () => window.removeEventListener("tapiz:open-guide", openGuide);
  }, []);

  /*
   * Proactively keeps the access token fresh for `assistant`/`student` (the SDK's `refreshableRoles`
   * — staff get no silent refresh, only the idle-lock re-auth prompt in `useIdleLock`). Previously
   * this only ran inside 3 opt-in autosave hooks, so a tab with no unsaved-work page open (e.g. just
   * browsing) never refreshed until an actual request 401'd. Mounted once here in the authenticated
   * shell so every route benefits, not just the pages that happened to wire it in already.
   */
  useEffect(() => {
    if (!user) return;
    return keepTokenFreshForUnload();
  }, [user]);

  useEffect(() => {
    mainRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [location.pathname]);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="tapiz-app-frame min-h-screen flex flex-col">
      {/* Mobile header */}
      <header className="app-mobile-header tapiz-app-frame sticky top-0 z-30 animate-fade-in-down sm:hidden">
        <div className="mx-auto px-4">
          <div className="flex items-center justify-between h-14">
            <LogoSection />
            <div className="flex items-center gap-1.5">
              <MobileSearchButton />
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
        onSettingsClick={() => {
          setMobileMenuOpen(false);
          navigate(settingsPath);
        }}
        onAppearanceClick={() => setShowAppearance(true)}
        onGuideClick={!isStudent ? () => setShowOnboarding(true) : undefined}
        onLogout={handleLogout}
      />

      <Suspense fallback={null}>
        {showAppearance && <AppearanceDialog onClose={() => setShowAppearance(false)} />}
      </Suspense>

      {/* Desktop layout: sidebar + content */}
      <div className="hidden sm:flex flex-1 min-h-0">
        <DesktopSidebar
          user={user}
          navItems={navItems}
          collapsed={sidebarCollapsed}
          isStudent={isStudent}
          showOnboarding={!isSuperAdmin && !isFacultyManager && showOnboarding}
          onToggleCollapse={() => setSidebarCollapsed((v) => {
            localStorage.setItem("sidebar-collapsed", String(!v));
            return !v;
          })}
          onSettingsOpen={() => navigate(settingsPath)}
          onOnboardingClose={() => setShowOnboarding(false)}
          onWhatsNewOpen={() => {
            setWhatsNewOpenCount((c) => c + 1);
            setShowWhatsNew(true);
          }}
          onLogout={handleLogout}
        />
        <Suspense fallback={null}>
          {isSuperAdmin && <AdminGuide open={showOnboarding} onClose={() => setShowOnboarding(false)} />}
          {isFacultyManager && <FMGuide open={showOnboarding} onClose={() => setShowOnboarding(false)} />}
        </Suspense>

        {/* Main content: a sheet over the frame, the same composition as the landing page. */}
        <main ref={mainRef} className="tapiz-app-sheet my-3 mr-3 flex-1 min-w-0 overflow-y-auto">
          <div className={`${wide ? "max-w-screen-2xl" : "max-w-5xl"} mx-auto w-full px-6`}>
            {/* Settings has no search bar; keep the same top inset so its header does not touch the sheet edge. */}
            {isSettingsRoute ? <div aria-hidden="true" className="h-6" /> : <PageSearchBar />}
            <div
              key={location.pathname}
              data-app-route-content="true"
              className="pb-6 animate-fade-in-up [animation-delay:60ms]"
            >
              {children}
            </div>
          </div>
        </main>
      </div>

      {/* Mobile main content */}
      <main className="tapiz-app-sheet sm:hidden mx-2 flex-1 pb-32">
        <div key={location.pathname} data-app-route-content="true" className="px-3 pt-4 animate-fade-in-up [animation-delay:60ms]">
          {children}
        </div>
      </main>

      <Suspense fallback={null}>
        {needsInstitutionSetup && (
          <InstitutionSetupDialog isAssistant={isAssistant} onDone={() => {}} />
        )}
      </Suspense>

      <Suspense fallback={null}>
        <WhatsNewModal key={whatsNewOpenCount} forceOpen={showWhatsNew} onForceOpenHandled={() => setShowWhatsNew(false)} />
      </Suspense>

      <CommandPalette navItems={navItems} />

      <IdleLockGuard />

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="app-scroll-top fixed bottom-20 right-4 sm:bottom-6 sm:right-6 p-2 bg-ink-100 text-txt-1 rounded-full shadow-md hover:bg-ink-200 hover:text-txt-1 transition-all z-50 focus:outline-none focus:ring-2 focus:ring-border border border-border/60"
          aria-label={t("common.backToTop")}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 10l7-7m0 0l7 7m-7-7v18" />
          </svg>
        </button>
      )}
    </div>
  );
}
