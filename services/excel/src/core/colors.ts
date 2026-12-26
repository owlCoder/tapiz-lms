// ──────────────────────────────────────────────────────────────────
//  Color Palette — Tapiz LMS: ink, lime, paper
//  Print-safe: light backgrounds only, ink for accents
// ──────────────────────────────────────────────────────────────────

/** RGB tuple used by ExcelJS fill / font color helpers. */
export type RGB = [number, number, number];

/** ARGB hex string used directly in ExcelJS (e.g. "FF1e4271"). */
export type ARGB = string;

/** Full palette — RGB tuples for ExcelJS color math. */
export const C: Record<string, RGB> = {
  // Primary — Light Ocean (light-mode values from UI)
  primary:    [16,  17,  18],   // ink #101112
  primary50:  [241, 241, 236],  // paper #f1f1ec
  primary100: [232, 232, 225],
  primary200: [220, 220, 211],  // line #dcdcd3
  primary300: [83,  86,  79],   // muted #53564f
  primary400: [16,  17,  18],
  primary600: [16,  17,  18],
  primary700: [16,  17,  18],
  primary800: [16,  17,  18],
  primary900: [16,  17,  18],

  // Semantic — print-safe
  emerald:    [15,  145, 132],  // #0f9184
  emerald50:  [209, 250, 229],
  amber:      [180, 83,  9],    // #b45309
  amber50:    [255, 251, 235],
  red:        [185, 28,  28],   // #b91c1c
  red50:      [254, 242, 242],
  blue:       [37,  99,  235],  // #2563eb
  blue50:     [239, 246, 255],

  // Grayscale
  gray50:  [248, 248, 245],
  gray100: [241, 241, 236],  // paper
  gray200: [220, 220, 211],  // line
  gray300: [198, 198, 187],
  gray400: [128, 131, 122],
  gray500: [83,  86,  79],   // muted
  gray600: [83,  86,  79],   // muted
  gray700: [51,  53,  47],
  gray800: [32,  33,  30],
  gray900: [16,  17,  18],   // ink
  white:   [255, 255, 255],
  // A fill behind ink text only, never a text colour.
  lime:    [198, 255, 61],   // #c6ff3d
};

/** Convert RGB tuple → ExcelJS ARGB hex string (fully opaque). */
export function argb([r, g, b]: RGB): ARGB {
  return `FF${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
}
