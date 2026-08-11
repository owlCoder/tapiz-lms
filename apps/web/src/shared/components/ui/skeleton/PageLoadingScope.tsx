import { type ReactNode, useCallback, useRef } from "react";
import { useLocation } from "react-router-dom";
import { PageLoadingScopeContext } from "./PageLoadingScopeContext";

function RoutePageLoadingScope({ children }: { children: ReactNode }) {
  const ownerId = useRef<string | null>(null);
  const claimBrandedLoader = useCallback((instanceId: string) => {
    if (ownerId.current === null) ownerId.current = instanceId;
    return ownerId.current === instanceId;
  }, []);

  return (
    <PageLoadingScopeContext.Provider value={{ claimBrandedLoader }}>
      {children}
    </PageLoadingScopeContext.Provider>
  );
}

/**
 * Keeps the branded loader to a single appearance during one route visit.
 * Later, section-level requests on the same page fall back to a quiet skeleton.
 */
export function PageLoadingScope({ children }: { children: ReactNode }) {
  const location = useLocation();
  // Query parameters select in-page state (settings tabs, filters, pagination).
  // Resetting the scope for them remounts the whole route and makes a tab change
  // look like a full page refresh. Only a pathname change starts a new page visit.
  const routeKey = location.pathname;
  return <RoutePageLoadingScope key={routeKey}>{children}</RoutePageLoadingScope>;
}
