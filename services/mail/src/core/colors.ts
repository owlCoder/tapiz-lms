// ──────────────────────────────────────────────────────────────────
//  Color Palette — Brand 2.0 "Ink & Ember"
//  Mirrors @tapizlabs/ui theme.css tokens (light values; dark values
//  are applied via @media (prefers-color-scheme: dark) in emailLayout.ts)
// ──────────────────────────────────────────────────────────────────

export const LIGHT = {
  bgPage: "#f7f6f9",
  bgSurface: "#ffffff",
  bgSurfaceMuted: "#f2f1f5",
  border: "#e8e7eb",
  borderHi: "#d1d0d3",
  textPrimary: "#171321",
  textSecondary: "#45424d",
  textMuted: "#74717a",
  textDisabled: "#a2a1a6",

  primary: "#7759c2",
  primaryHover: "#654aa8",
  primaryDark: "#402e6d",
  primarySoft: "#f6f3fe",
  primarySoftBorder: "#e3d6ff",
  onPrimary: "#ffffff",

  signal: "#e24329",
  signalSoft: "#fef0e7",

  success: "#327338",
  successSoft: "#eaf5eb",
  warning: "#b45309",
  warningSoft: "#fef3e0",
  danger: "#cb3446",
  dangerSoft: "#fdeced",
} as const;

export const DARK = {
  bgPage: "#0d0b14",
  bgSurface: "#171321",
  bgSurfaceMuted: "#1f1c2e",
  border: "#2a2638",
  borderHi: "#3d3950",
  textPrimary: "#ffffff",
  textSecondary: "#d1d0d3",
  textMuted: "#a2a1a6",
  textDisabled: "#74717a",

  primary: "#a989f5",
  primaryHover: "#9877e0",
  primaryDark: "#2d2050",
  primarySoft: "#221c33",
  primarySoftBorder: "#3d3364",
  onPrimary: "#171321",

  signal: "#fc6d26",
  signalSoft: "#2a2118",

  success: "#48a651",
  successSoft: "#16261a",
  warning: "#ffb800",
  warningSoft: "#2b2213",
  danger: "#f24f63",
  dangerSoft: "#2b171b",
} as const;
