// ──────────────────────────────────────────────────────────────────
//  Color Palette — matches Tapiz UI CSS custom properties
//  Primary: Electric Cyan (--color-primary-* series)
//  Print-safe: light backgrounds only
// ──────────────────────────────────────────────────────────────────

/** RGB tuple used by ExcelJS fill / font color helpers. */
export type RGB = [number, number, number];

/** ARGB hex string used directly in ExcelJS (e.g. "FF0e7490"). */
export type ARGB = string;

/** Full palette — RGB tuples for ExcelJS color math. */
export const C: Record<string, RGB> = {
  // Primary — Electric Cyan (light-mode values from UI)
  primary:    [14,  116, 144],  // 500  #0e7490
  primary50:  [232, 251, 255],  // 50   #e8fbff
  primary100: [199, 245, 255],  // 100  #c7f5ff
  primary200: [153, 238, 255],  // 200  #99eeff
  primary300: [14,  165, 201],  // 300  #0ea5c9
  primary400: [8,   145, 178],  // 400  #0891b2
  primary600: [20,  150, 179],  // 600  #1496b3
  primary700: [14,  112, 136],  // 700  #0e7088
  primary800: [10,  79,  96],   // 800  #0a4f60
  primary900: [6,   47,  59],   // 900  #062f3b

  // Semantic — print-safe
  emerald:    [5,   150, 105],  // #059669
  emerald50:  [209, 250, 229],
  amber:      [180, 83,  9],    // #b45309
  amber50:    [255, 251, 235],
  red:        [185, 28,  28],   // #b91c1c
  red50:      [254, 242, 242],
  blue:       [37,  99,  235],  // #2563eb
  blue50:     [239, 246, 255],

  // Grayscale
  gray50:  [249, 250, 251],
  gray100: [243, 244, 246],
  gray200: [229, 231, 235],
  gray300: [209, 213, 219],
  gray400: [156, 163, 175],
  gray500: [107, 114, 128],
  gray600: [75,  85,  99],
  gray700: [55,  65,  81],
  gray800: [31,  41,  55],
  gray900: [17,  24,  39],
  white:   [255, 255, 255],
};

/** Convert RGB tuple → ExcelJS ARGB hex string (fully opaque). */
export function argb([r, g, b]: RGB): ARGB {
  return `FF${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`.toUpperCase();
}
