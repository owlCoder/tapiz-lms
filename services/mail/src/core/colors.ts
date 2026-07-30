// ──────────────────────────────────────────────────────────────────
//  Color Palette — Tapiz LMS "Ocean"
//  Mirrors the @tapizlabs/ui ocean skin. Transactional email has no
//  per-user skin context, so Ocean is the stable, product-level default.
// ──────────────────────────────────────────────────────────────────

export const LIGHT = {
  bgPage: "#f5f7fa",
  bgSurface: "#ffffff",
  bgSurfaceMuted: "#eef2f7",
  border: "#e2e8f0",
  borderHi: "#cbd5e1",
  textPrimary: "#101725",
  textSecondary: "#414d61",
  textMuted: "#6b7789",
  textDisabled: "#9aa4b5",

  primary: "#2f6ab6",
  primaryHover: "#265593",
  primaryDark: "#1e4271",
  primarySoft: "#eff6ff",
  primarySoftBorder: "#c6dffd",
  onPrimary: "#ffffff",

  signal: "#0f9184",
  signalSoft: "#e8f8f5",

  success: "#327338",
  successSoft: "#eaf5eb",
  warning: "#b45309",
  warningSoft: "#fef3e0",
  danger: "#cb3446",
  dangerSoft: "#fdeced",
} as const;

export const DARK = {
  bgPage: "#0a0d15",
  bgSurface: "#121724",
  bgSurfaceMuted: "#1a2030",
  border: "#242b3c",
  borderHi: "#3a4256",
  textPrimary: "#ffffff",
  textSecondary: "#d0d3da",
  textMuted: "#a0a6b2",
  textDisabled: "#707786",

  primary: "#7fb5f2",
  primaryHover: "#5d9be6",
  primaryDark: "#152e4f",
  primarySoft: "#1a2940",
  primarySoftBorder: "#2f527d",
  onPrimary: "#0d1c31",

  signal: "#17b3a3",
  signalSoft: "#112c2b",

  success: "#48a651",
  successSoft: "#16261a",
  warning: "#ffb800",
  warningSoft: "#2b2213",
  danger: "#f24f63",
  dangerSoft: "#2b171b",
} as const;
