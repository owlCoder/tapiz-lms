import { useState, useLayoutEffect, ReactNode, useCallback } from "react";
import { flushSync } from "react-dom";
import { ThemeContext } from "../shared/hooks/useTheme";
import { themeSchema, type Theme } from "./ThemeContext.types";

// Apply class synchronously — before any paint — to avoid flash
function applyThemeClass(t: Theme) {
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

type VTDocument = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return themeSchema.catch("light").parse(localStorage.getItem("ev-theme"));
  });

  // useLayoutEffect fires synchronously after DOM mutation but before browser paint.
  // This ensures the correct class is on <html> before the first pixel is drawn.
  useLayoutEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    if ((t === "dark") === root.classList.contains("dark")) return;

    // Disable the design-system's per-element transitions (background-color 180ms,
    // color 120ms on `html *`) for the duration of the switch. Without this, those
    // transitions fire after the view-transition crossfade ends, producing the
    // "half dark, half light" lag.
    root.classList.add("theme-switching");

    const apply = () => {
      flushSync(() => {
        applyThemeClass(t);
        localStorage.setItem("ev-theme", t);
        setThemeState(t);
      });
    };

    const doc = document as VTDocument;
    if (doc.startViewTransition) {
      const vt = doc.startViewTransition(apply);
      // Re-enable transitions only after the crossfade is fully done
      vt.finished.then(() => root.classList.remove("theme-switching"));
    } else {
      apply();
      root.classList.remove("theme-switching");
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
