import { useState, useLayoutEffect, ReactNode, useCallback } from "react";
import { ThemeContext } from "../shared/hooks/useTheme";

type Theme = "light" | "dark";

export interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

// Apply class synchronously — before any paint — to avoid flash
function applyThemeClass(t: Theme) {
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else              root.classList.remove("dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem("ev-theme") as Theme) ?? "dark";
  });

  // useLayoutEffect fires synchronously after DOM mutation but before browser paint.
  // This ensures the correct class is on <html> before the first pixel is drawn.
  useLayoutEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    // Step 1: instantly freeze all CSS transitions so there's zero flash
    const noTransition = document.createElement("style");
    noTransition.id = "__theme-freeze__";
    noTransition.textContent =
      `*, *::before, *::after {
        transition: none !important;
        animation: none !important;
      }`;
    document.head.appendChild(noTransition);

    // Step 2: apply class synchronously — same tick, before React re-renders
    applyThemeClass(t);

    // Step 3: update React state and storage
    setThemeState(t);
    localStorage.setItem("ev-theme", t);

    // Step 4: wait two frames (ensures browser has committed the new colors),
    // then remove the freeze so transitions work normally again
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        document.getElementById("__theme-freeze__")?.remove();
      });
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
