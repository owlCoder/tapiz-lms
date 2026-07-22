import { useState, useLayoutEffect, ReactNode, useCallback, useEffect } from "react";
import { flushSync } from "react-dom";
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

type VTDocument = Document & {
  startViewTransition?: (cb: () => void) => { finished: Promise<void> };
};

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

  // Smooth toggle: same technique as tapiz-boards (ThemeProvider.tsx) — a
  // View Transition crossfades the whole page old->new instead of relying on
  // per-element background/color transitions (which don't fire for the
  // var()-driven colors most components use anyway). `theme-switching`
  // disables the design-system's own per-element transitions for the
  // duration of the capture so they can't kick in and cause a "half dark,
  // half light" per-element lag while the View Transition is running.
  // flushSync is required here (not in a lifecycle method — this callback
  // only ever runs from a user-triggered toggle click) so the state update
  // and DOM mutation land synchronously inside startViewTransition's
  // callback, which is what the API needs to capture an accurate "after"
  // snapshot. A prior version of this file called flushSync from inside a
  // lifecycle-adjacent path and crashed ("flushSync was called from inside a
  // lifecycle method") — that failure mode does not apply here since this
  // only fires from the toggle's onClick.
  const applyResolvedTheme = useCallback((t: Theme) => {
    const root = document.documentElement;
    if ((t === "dark") === root.classList.contains("dark")) return;

    root.classList.add("theme-switching");
    const cleanup = () => root.classList.remove("theme-switching");

    // setThemeState must always run, and the class/localStorage state must
    // never end up depending on the View Transition succeeding — if
    // startViewTransition (or flushSync inside it) throws for any reason,
    // fall back to a plain state update so the toggle still takes effect;
    // only the crossfade animation is lost, not the theme itself.
    const apply = () => setThemeState(t);

    const doc = document as VTDocument;
    try {
      if (doc.startViewTransition) {
        const vt = doc.startViewTransition(() => flushSync(apply));
        vt.finished.then(cleanup, cleanup);
        return;
      }
    } catch {
      // fall through to the plain-update path below
    }

    apply();
    requestAnimationFrame(() => requestAnimationFrame(cleanup));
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
