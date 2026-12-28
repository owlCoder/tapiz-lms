// ──────────────────────────────────────────────────────────────────
//  Color Palette — Tapiz LMS: ink, lime, paper
//  Lime is only ever a fill behind ink text (`accent`, `primarySoft`),
//  never a text colour on white or paper.
// ──────────────────────────────────────────────────────────────────

export const LIGHT = {
  bgPage: "#f1f1ec",
  bgSurface: "#ffffff",
  bgSurfaceMuted: "#f1f1ec",
  border: "#dcdcd3",
  borderHi: "#c6c6bb",
  textPrimary: "#101112",
  textSecondary: "#33352f",
  textMuted: "#53564f",
  textDisabled: "#666961",

  accent: "#c6ff3d",

  primary: "#101112",
  primaryHover: "#2b2d2a",
  primaryDark: "#101112",
  primarySoft: "#c6ff3d",
  primarySoftBorder: "#c6ff3d",
  onPrimary: "#ffffff",

  success: "#327338",
  successSoft: "#eaf5eb",
  warning: "#b45309",
  warningSoft: "#fef3e0",
  danger: "#cb3446",
  dangerSoft: "#fdeced",
} as const;
