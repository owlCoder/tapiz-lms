import { useState, useLayoutEffect, ReactNode, useCallback } from "react";
import { ThemeContext } from "../shared/hooks/useTheme";
import { themeSchema, type Theme } from "./ThemeContext.types";

// Apply class synchronously — before any paint — to avoid flash
function applyThemeClass(t: Theme) {
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return themeSchema.catch("dark").parse(localStorage.getItem("ev-theme"));
  });

  // useLayoutEffect fires synchronously after DOM mutation but before browser paint.
  // This ensures the correct class is on <html> before the first pixel is drawn.
  useLayoutEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    setThemeState((current) => {
      if (current === t) return current;

      const root = document.documentElement;
      root.classList.add("theme-transitioning");
      applyThemeClass(t);
      localStorage.setItem("ev-theme", t);

      window.setTimeout(() => {
        root.classList.remove("theme-transitioning");
      }, 520);

      return t;
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
