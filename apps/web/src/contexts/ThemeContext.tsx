import { useState, useLayoutEffect, ReactNode, useCallback } from "react";
import { flushSync } from "react-dom";
import { ThemeContext } from "../shared/hooks/useTheme";
import { themeSchema, skinSchema, type Skin, type Theme } from "./ThemeContext.types";

// Apply class synchronously — before any paint — to avoid flash
function applyThemeClass(t: Theme) {
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return themeSchema.catch("light").parse(localStorage.getItem("ev-theme"));
  });

  // Skin choice is only *stored* here; the `data-skin` attribute is applied by
  // useApplySkin (app shell UILayout + auth pages), so landing/public pages
  // always keep the default Ink & Ember brand.
  const [skin, setSkinState] = useState<Skin>(() => {
    return skinSchema.catch("ocean").parse(localStorage.getItem("ev-skin"));
  });

  // Persist the resolved skin if localStorage held nothing/garbage, so the
  // index.html pre-paint script and React can never disagree on the fallback.
  useLayoutEffect(() => {
    if (localStorage.getItem("ev-skin") !== skin) localStorage.setItem("ev-skin", skin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const setSkin = useCallback((s: Skin) => {
    localStorage.setItem("ev-skin", s);
    setSkinState(s);
  }, []);

  // useLayoutEffect fires synchronously after DOM mutation but before browser paint.
  // This ensures the correct class is on <html> before the first pixel is drawn.
  useLayoutEffect(() => {
    applyThemeClass(theme);
  }, [theme]);

  const setTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    if ((t === "dark") === root.classList.contains("dark")) return;

    // Disable the design-system's per-element transitions (background-color 180ms,
    // color 120ms on `html *`) for the duration of the switch, so the theme flips
    // in one frame instead of a "half dark, half light" per-element lag. The switch
    // is applied synchronously — no view-transition crossfade, which snapshots the
    // whole DOM and visibly stutters on heavy pages.
    root.classList.add("theme-switching");

    flushSync(() => {
      applyThemeClass(t);
      localStorage.setItem("ev-theme", t);
      setThemeState(t);
    });

    // Re-enable transitions after the swapped colors have painted.
    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove("theme-switching"));
    });
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, skin, setSkin }}>
      {children}
    </ThemeContext.Provider>
  );
}
