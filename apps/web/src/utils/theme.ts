/**
 * Theme utilities for reading CSS custom properties at runtime.
 * Replaces the duplicated `getPrimary` / `getPrimaryColor` helpers
 * that existed inline in every chart component.
 */

/** Read a `--color-primary-{shade}` CSS variable (e.g. 600, 700). */
export function getPrimary(shade: number): string {
  return (
    getComputedStyle(document.documentElement)
      .getPropertyValue(`--color-primary-${shade}`)
      .trim() || "#6d28d9"
  );
}

/** Read an arbitrary CSS custom property by its full name. */
export function getCssVar(name: string, fallback = "#6d28d9"): string {
  return (
    getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback
  );
}
