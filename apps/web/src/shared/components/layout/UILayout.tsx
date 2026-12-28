import { useNamespace } from '../../../i18n/useNamespace';
// Main app shell - one top bar with section menus on wide screens, bottom bar on phones and tablets.
import { ReactNode, Suspense, lazy, useState, useEffect, useLayoutEffect, useCallback, useRef } from "react";
import { CommandPalette } from "../../../features/search";
import { useCommandPalette } from "../../../features/search";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../../../features/auth/hooks/useAuth";
import { keepTokenFreshForUnload } from "@tapizlabs/sdk/auth";
import { MobileDrawerMenu } from "./mobile/MobileDrawerMenu";
import { TopBar } from "./shell/TopBar";
import { findActiveItem } from "./shell/activeNav";
// The hook alone: the feature index would pull the charts and the editor into the first load.
import { useGradingQueue } from "../../../features/knowledge/components/practical/grading-queue/useGradingQueue";
import "./shell/shell.css";
import { getNavForRole } from "../../../config/navConfig";
import type { NavEntry } from "../../../types/NavItem";
import { assistantRoutes } from "../../../app/routing/routeCatalog";

const InstitutionSetupDialog = lazy(() =>
  import("../../../features/auth/components/InstitutionSetupDialog").then((m) => ({ default: m.InstitutionSetupDialog }))
);
const WhatsNewModal = lazy(() =>
  import("../../../features/whats-new").then((m) => ({ default: m.WhatsNewModal }))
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

  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const [whatsNewOpenCount, setWhatsNewOpenCount] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const mainRef = useRef<HTMLElement>(null);

  // Work waiting to be graded is counted on its menu row.
  const gradingQueue = useGradingQueue(user?.role === "assistant");
  const waiting = gradingQueue.data?.length ?? 0;
  const navItems: NavEntry[] = getNavForRole(user?.role, t, { grading: waiting });
  const isStudent = user?.role === "student";
  const isAssistant = user?.role === "assistant";
  const settingsPath =
    user?.role === "super_admin" ? "/settings" :
    user?.role === "faculty_manager" ? "/settings" :
    user?.role === "assistant" ? assistantRoutes.settings :
    "/dashboard/settings";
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

  // Keep refreshable sessions current across authenticated routes.
  useEffect(() => {
    if (!user) return;
    return keepTokenFreshForUnload();
  }, [user]);

  // Before the new page paints: scrolling afterwards shows it at the old position and then jumps.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [location.pathname]);

  const activeTo = findActiveItem(navItems, location.pathname)?.to;
  const activeLabel = findActiveItem(navItems, location.pathname)?.label;
  // Every signed-in page gets its own tab title.
  useEffect(() => {
    document.title = activeLabel ? `${activeLabel} · Tapiz LMS` : "Tapiz LMS";
  }, [activeLabel, location.pathname]);
  const homePath = navItems[0]?.kind === "item" ? navItems[0].item.to : "/dashboard";

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="flex min-h-screen flex-col">
      <a href="#sadrzaj" className="app-skip-link">{t("sidebar.skipToContent")}</a>
      <TopBar
        user={user}
        homePath={homePath}
        navItems={navItems}
        activeTo={activeTo}
        onSettings={() => navigate(settingsPath)}
        onWhatsNew={() => {
          setWhatsNewOpenCount((c) => c + 1);
          setShowWhatsNew(true);
        }}
        onLogout={handleLogout}
      />

      <MobileDrawerMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        user={user}
        navItems={navItems}
        location={location}
      />

      {/* One main element for every screen size, so ids and effects exist only once. */}
      <main ref={mainRef} id="sadrzaj" tabIndex={-1} className={`app-main flex-1 ${wide ? "max-w-screen-2xl" : "max-w-6xl"}`}>
        <div key={location.pathname} data-app-route-content="true" className="app-route">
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

      {showScrollTop && (
        <button
          onClick={scrollToTop}
          className="app-scroll-top fixed bottom-20 right-4 lg:bottom-6 lg:right-6 p-2 bg-ink-100 text-txt-1 rounded-full shadow-md hover:bg-ink-200 hover:text-txt-1 transition-all z-50 focus:outline-none focus:ring-2 focus:ring-border border border-border/60"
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
