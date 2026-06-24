import type { BadgePaletteItem } from "./types";

export const TYPE_COLORS: Record<string, BadgePaletteItem> = {
  new: { color: "#1D9E75", bg: "rgba(29,158,117,0.12)" },
  improved: { color: "#378ADD", bg: "rgba(55,138,221,0.12)" },
  fix: { color: "#BA7517", bg: "rgba(186,117,23,0.12)" },
};

export const TAG_COLORS: Record<string, BadgePaletteItem> = {
  release: { color: "var(--color-primary-300)", bg: "color-mix(in srgb, var(--color-primary-300) 10%, transparent)" },
  stable: { color: "#1D9E75", bg: "rgba(29,158,117,0.12)" },
  hotfix: { color: "#D4537E", bg: "rgba(212,83,126,0.12)" },
};

export const LOCALE_MAP: Record<string, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
  hu: "hu-HU",
  fr: "fr-FR",
};
