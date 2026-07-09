import { useLayoutEffect } from "react";
import { useTheme } from "../../../shared/hooks/useTheme";

/**
 * The landing page is light-first (GitLab-style marketing look): when the
 * visitor has no saved theme preference yet, open it in light mode. An
 * explicit choice (stored by the theme toggle) is always respected.
 */
export function useLandingDefaultTheme() {
  const { setTheme } = useTheme();

  useLayoutEffect(() => {
    if (localStorage.getItem("ev-theme") === null) {
      setTheme("light");
    }
  }, [setTheme]);
}
