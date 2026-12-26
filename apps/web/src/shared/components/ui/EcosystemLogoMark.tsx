import { LmsMark } from "./LmsMark";

export type LogoMarkVariant = "lms" | "boards" | "playground" | "whiteboard" | "cloud" | "specs" | "sentinel" | "pulse" | "vault";

/**
 * Local replacement for `@tapizlabs/ui`'s `LogoMark` (being phased out of the
 * design system - each product now owns its brand glyph instead of a shared
 * component). `LogoMark` itself is still present and published in
 * `@tapizlabs/ui@2.2.1` (not yet deleted from `tapiz-design-system`) because
 * `tapiz-specsgen` and `tapiz-whiteboard` are still pinned to the pre-2.0
 * `^0.2.30` range and depend on it directly - it can only be removed from the
 * design system once those two repos also migrate off it. LMS, Boards,
 * Cloud-status, and Sentinel have all migrated to this local-glyph pattern.
 * Paths are 1:1 copies of `newicons/mark/*.svg` (repo root `newicons/`) - do
 * not redraw/re-derive the geometry, only the background is adapted per
 * `tone`. LMS's accent is pinned to Ocean blue (`#5b74e8`, swapped with
 * Boards' `#7759c2`) per the ecosystem-versioning decision to make Ocean the
 * LMS default skin.
 *
 * Rendering is 3 overlaid strokes (ink bar, then a halo stroke in the
 * surrounding background color, then the color thread) instead of an SVG
 * `<mask>` - the halo stroke visually punches the crossing gap. Simpler and
 * avoids `<mask>` id-collision/hydration edge cases across repeated icons.
 */
const GLYPHS: Record<LogoMarkVariant, { barPath: string; accentPath: string; accent: string }> = {
  lms: {
    barPath: "M18 8 V34 H36",
    accentPath: "M30 14 L40 24",
    accent: "#5b74e8",
  },
  boards: {
    barPath: "M13 10 V34 M24 8 V28 M35 14 V40",
    accentPath: "M6 24 H42",
    accent: "#7759c2",
  },
  whiteboard: {
    barPath: "M8 30 H40",
    accentPath: "M9 38 C14 12, 22 12, 24 26 C26 40, 34 40, 39 14",
    accent: "#23a094",
  },
  playground: {
    barPath: "M17 8 V40",
    accentPath: "M15 13 L35 24 L15 35",
    accent: "#fc6d26",
  },
  cloud: {
    barPath: "M8 34 H40",
    accentPath: "M11 41 C7 17, 41 17, 37 41",
    accent: "#3fa3dc",
  },
  specs: {
    barPath: "M12 15 H40 M12 33 H32",
    accentPath: "M17 7 V41",
    accent: "#6f9d33",
  },
  pulse: {
    barPath: "M8 24 H40",
    accentPath: "M12 34 L19 10 L27 38 L34 16",
    accent: "#e24329",
  },
  sentinel: {
    barPath: "M11 24 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0",
    accentPath: "M10 38 L38 10",
    accent: "#d9930d",
  },
  vault: {
    // Padlock shackle (ink bar) sitting on top of the padlock body (accent).
    barPath: "M15 22 V16 a9 9 0 1 1 18 0 V22",
    accentPath: "M11 22 H37 V40 H11 Z",
    // Crimson skin's light-mode accent (`--tapiz-skin-crimson-accent` in theme.css) -
    // Vault's default brand accent is the "crimson" TAPIZ_SKIN, unused by any other product.
    accent: "#b83b3b",
  },
};

const TILE_BG = "#f6f4fa";
const TILE_BORDER = "#e7e2f0";
const INK = "#221c30";

export function EcosystemLogoMark({
  variant,
  size = 22,
  tone = "solid",
  haloVar = "--tapiz-bg-surface",
  className,
}: {
  variant: LogoMarkVariant;
  size?: number;
  /**
   * "solid" = newicons/icon/*.svg (tile + ink bar + accent stroke).
   * "glyph" = newicons/mark/*.svg (ink bar + accent stroke, no tile) - halo
   *   must match whatever surface it's drawn on, see `haloVar`.
   * "mono" = newicons/mono/*.svg (single glyph colour via `currentColor` so
   *   it inverts with the theme - white on dark, ink-black on light).
   */
  tone?: "solid" | "glyph" | "mono";
  /**
   * CSS variable name (with leading `--`) providing the halo color for
   * "glyph" tone - must resolve to whatever surface the mark is drawn on, or
   * the crossing-gap effect shows as a solid unmasked bar. Defaults to the
   * app's main surface token; pass e.g. `--lp-bg` on the landing page, which
   * uses its own scoped background variable instead.
   *
   * Note: both "glyph" and "mono" render the ink bar via `currentColor` (only
   * "solid" uses the fixed dark ink) so a "glyph" consumer stays theme-aware
   * by setting `color` on the element/ancestor (e.g. a theme-flipping token),
   * independently of `--lp-text`. The per-product accent thread is unaffected
   * and keeps its real brand color for both "glyph" and "solid".
   */
  haloVar?: string;
  className?: string;
}) {
  if (variant === "lms") return <LmsMark size={size} className={className} />;
  const glyph = GLYPHS[variant];
  const ink = tone !== "solid" ? "currentColor" : INK;
  const accent = tone === "mono" ? "currentColor" : glyph.accent;
  const halo = tone === "solid" ? TILE_BG : tone === "mono" ? "none" : `var(${haloVar})`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      xmlns="http://www.w3.org/2000/svg"
    >
      {tone === "solid" && (
        <>
          <rect width="48" height="48" rx="11.5" fill={TILE_BG} />
          <rect x="0.5" y="0.5" width="47" height="47" rx="11" fill="none" stroke={TILE_BORDER} />
        </>
      )}
      <path d={glyph.barPath} stroke={ink} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      {tone !== "mono" && (
        <path d={glyph.accentPath} stroke={halo} strokeWidth={15} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      )}
      <path d={glyph.accentPath} stroke={accent} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
