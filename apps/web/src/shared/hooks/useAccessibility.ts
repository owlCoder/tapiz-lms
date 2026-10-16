import { useCallback, useSyncExternalStore } from "react";

/** Root font-size step - Tailwind sizes are rem-based, so this scales the whole UI. */
export type A11yFontScale = "sm" | "md" | "lg" | "xl";

/** Display density: compact tightens table rows, the sidebar and the page rhythm. */
export type DisplayDensity = "comfortable" | "compact";

/** Display and accessibility preferences; per device, applied to <html> before first paint. */
export interface AccessibilityPrefs {
  fontScale: A11yFontScale;
  reduceMotion: boolean;
  underlineLinks: boolean;
  highContrast: boolean;
  density: DisplayDensity;
}

const FONT_KEY = "ev-a11y-font";
const MOTION_KEY = "ev-a11y-motion";
const LINKS_KEY = "ev-a11y-links";
const CONTRAST_KEY = "ev-a11y-contrast";
const DENSITY_KEY = "ev-density";

const FONT_SCALES: A11yFontScale[] = ["sm", "md", "lg", "xl"];

function readPrefs(): AccessibilityPrefs {
  const font = localStorage.getItem(FONT_KEY);
  return {
    fontScale: FONT_SCALES.includes(font as A11yFontScale) ? (font as A11yFontScale) : "md",
    reduceMotion: localStorage.getItem(MOTION_KEY) === "1",
    underlineLinks: localStorage.getItem(LINKS_KEY) === "1",
    highContrast: localStorage.getItem(CONTRAST_KEY) === "1",
    density: localStorage.getItem(DENSITY_KEY) === "compact" ? "compact" : "comfortable",
  };
}

function applyPrefs(prefs: AccessibilityPrefs) {
  const root = document.documentElement;
  if (prefs.fontScale === "md") root.removeAttribute("data-a11y-font");
  else root.setAttribute("data-a11y-font", prefs.fontScale);
  root.classList.toggle("a11y-reduce-motion", prefs.reduceMotion);
  root.classList.toggle("a11y-underline-links", prefs.underlineLinks);
  root.classList.toggle("a11y-high-contrast", prefs.highContrast);
  if (prefs.density === "compact") root.setAttribute("data-density", "compact");
  else root.removeAttribute("data-density");
}

let current: AccessibilityPrefs = { fontScale: "md", reduceMotion: false, underlineLinks: false, highContrast: false, density: "comfortable" };
const listeners = new Set<() => void>();

function setPrefs(next: AccessibilityPrefs) {
  current = next;
  localStorage.setItem(FONT_KEY, next.fontScale);
  localStorage.setItem(MOTION_KEY, next.reduceMotion ? "1" : "0");
  localStorage.setItem(LINKS_KEY, next.underlineLinks ? "1" : "0");
  localStorage.setItem(CONTRAST_KEY, next.highContrast ? "1" : "0");
  localStorage.setItem(DENSITY_KEY, next.density);
  applyPrefs(next);
  listeners.forEach((l) => l());
}

/** Call once at startup (before first paint) so stored prefs apply immediately. */
export function initAccessibility(): void {
  current = readPrefs();
  applyPrefs(current);
}

export function useAccessibility() {
  const prefs = useSyncExternalStore(
    (onChange) => {
      listeners.add(onChange);
      return () => listeners.delete(onChange);
    },
    () => current,
  );

  const setFontScale = useCallback((fontScale: A11yFontScale) => setPrefs({ ...current, fontScale }), []);
  const setReduceMotion = useCallback((reduceMotion: boolean) => setPrefs({ ...current, reduceMotion }), []);
  const setUnderlineLinks = useCallback((underlineLinks: boolean) => setPrefs({ ...current, underlineLinks }), []);
  const setHighContrast = useCallback((highContrast: boolean) => setPrefs({ ...current, highContrast }), []);
  const setDensity = useCallback((density: DisplayDensity) => setPrefs({ ...current, density }), []);

  return { ...prefs, setFontScale, setReduceMotion, setUnderlineLinks, setHighContrast, setDensity };
}
