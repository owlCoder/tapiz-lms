// ──────────────────────────────────────────────────────────────────
//  Color Palette — matches Tapiz UI CSS custom properties
//  Primary: Light Ocean (--color-primary-* series)
//  Print-safe: light backgrounds only, no dark fills except accents
// ──────────────────────────────────────────────────────────────────
export type RGB = [number, number, number];
export const C: Record<string, RGB> = {
  // Primary — Light Ocean
  primary:    [30,  66,  113],  // 500  #1e4271  (light-ocean primary-500)
  primary50:  [238, 242, 247],  // 50   #eef2f7
  primary100: [224, 232, 242],  // 100  approx tint of primary-300
  primary200: [186, 205, 227],  // 200  approx tint of primary-300
  primary300: [47,  106, 182],  // 300  #2f6ab6  (light-ocean primary-300)
  primary400: [38,  85,  147],  // 400  #265593  (light-ocean primary-400)
  primary600: [30,  66,  113],  // 600  #1e4271
  primary700: [24,  53,  90],   // 700  darker shade of primary-500
  primary800: [18,  40,  68],   // 800  darker shade of primary-500
  primary900: [12,  27,  45],   // 900  darker shade of primary-500

  // Semantic — print-safe, light tint backgrounds
  emerald:    [15,  145, 132],  // #0f9184 (light-ocean success-400)
  emerald50:  [209, 250, 229],
  amber:      [180, 83,  9],    // #b45309
  amber50:    [255, 251, 235],
  red:        [185, 28,  28],   // #b91c1c
  red50:      [254, 242, 242],
  blue:       [37,  99,  235],  // #2563eb
  blue50:     [239, 246, 255],

  // Grayscale — light mode (white paper)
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
