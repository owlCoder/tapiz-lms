import { useLayoutEffect } from "react";
import { useTheme } from "../../../shared/hooks/useTheme";

/**
 * The landing page is light-ONLY (editorial/warm-academic-trust redesign):
 * there is no dark variant of `.lp-page` anymore, so this always forces
 * light mode rather than merely defaulting to it for first-time visitors.
 * An explicit dark preference saved from inside the authenticated app is
 * intentionally overridden here for the duration of this page.
 */
export function useLandingDefaultTheme() {
  const { theme, setTheme } = useTheme();

  useLayoutEffect(() => {
    if (theme !== "light") {
      setTheme("light");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-run when leaving/entering light mode, not on every setTheme identity change.
  }, [theme]);
}
