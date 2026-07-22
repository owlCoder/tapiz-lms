import { useState, useLayoutEffect, ReactNode, useCallback, useEffect } from "react";
import { ThemeContext } from "../shared/hooks/useTheme";
import { themeModeSchema, skinSchema, type Skin, type Theme, type ThemeMode } from "./ThemeContext.types";

function systemPrefersDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function resolveTheme(mode: ThemeMode): Theme {
  return mode === "auto" ? (systemPrefersDark() ? "dark" : "light") : mode;
}

// Apply class synchronously - before any paint - to avoid flash
function applyThemeClass(t: Theme) {
  const root = document.documentElement;
  if (t === "dark") root.classList.add("dark");
  else root.classList.remove("dark");
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(() => {
    return themeModeSchema.catch("light").parse(localStorage.getItem("ev-theme"));
  });
  const [theme, setThemeState] = useState<Theme>(() => resolveTheme(themeMode));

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

  // Disable the design-system's per-element transitions (background-color 180ms,
  // color 120ms on `html *`) for the duration of the switch, so the theme flips
  // in one frame instead of a "half dark, half light" per-element lag. The class
  // itself is applied by the `useLayoutEffect` below (keyed on `theme` state) —
  // this callback only flags the transition window and updates state; it must
  // NOT also call applyThemeClass itself, since in React 18/19 dev StrictMode
  // this function runs twice per state update, and a second direct class write
  // here race with the layout effect's write and could leave the class removed
  // right after it was added (previously masked by a flushSync call that threw
  // "flushSync was called from inside a lifecycle method" and silently no-op'd
  // the whole toggle).
  const applyResolvedTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    if ((t === "dark") === root.classList.contains("dark")) return;

    root.classList.add("theme-switching");
    setThemeState(t);
    requestAnimationFrame(() => {
      requestAnimationFrame(() => root.classList.remove("theme-switching"));
    });
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    localStorage.setItem("ev-theme", mode);
    setThemeModeState(mode);
    applyResolvedTheme(resolveTheme(mode));
  }, [applyResolvedTheme]);

  // Explicit light/dark choice (toggle buttons) - also drops out of "auto" mode.
  const setTheme = useCallback((t: Theme) => setThemeMode(t), [setThemeMode]);

  // While in "auto" mode, follow the OS/browser preference live.
  useEffect(() => {
    if (themeMode !== "auto") return;
    const mql = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyResolvedTheme(resolveTheme("auto"));
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, [themeMode, applyResolvedTheme]);

  return (
    <ThemeContext.Provider value={{ theme, themeMode, setTheme, setThemeMode, skin, setSkin }}>
      {children}
    </ThemeContext.Provider>
  );
}
