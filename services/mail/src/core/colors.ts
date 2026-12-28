// ──────────────────────────────────────────────────────────────────
//  Color Palette — Tapiz LMS "Čelik": steel blue on cool greys.
//  Mirrors docs/design-guide.md in the LMS repo. Mail is light only.
// ──────────────────────────────────────────────────────────────────

export const LIGHT = {
  bgPage: "#f5f6f7",
  bgSurface: "#ffffff",
  bgSurfaceMuted: "#f5f6f7",
  bgSunk: "#eaecee",
  border: "#e0e3e7",
  borderHi: "#c9ced6",
  textPrimary: "#101112",
  textSecondary: "#343945",
  textMuted: "#525866",
  textDisabled: "#6b7280",

  accent: "#3d5a80",
  accentLight: "#b4cae6",

  primary: "#3d5a80",
  primaryHover: "#324a69",
  primaryDark: "#101112",
  primarySoft: "#eef2f8",
  primarySoftBorder: "#d3deed",
  onPrimary: "#ffffff",

  success: "#2f6f36",
  successSoft: "#eaf5eb",
  warning: "#963a09",
  warningSoft: "#fdf1e8",
  warningBorder: "#f2d5c0",
  danger: "#b42318",
  dangerSoft: "#fdeceb",
} as const;
