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
      .trim() || "#7fb5f2"
  );
}

/** Read an arbitrary CSS custom property by its full name. */
export function getCssVar(name: string, fallback = "#7fb5f2"): string {
  const styles = getComputedStyle(document.documentElement);

  if (name === "--color-border") {
    return styles.getPropertyValue("--chart-grid-color").trim() || "rgba(148, 163, 184, 0.18)";
  }

  if (name === "--color-border-hi" || name === "--color-txt-3") {
    return styles.getPropertyValue("--chart-axis-color").trim() || styles.getPropertyValue(name).trim() || fallback;
  }

  return styles.getPropertyValue(name).trim() || fallback;
}
