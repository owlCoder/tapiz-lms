import { z } from "zod";
import { TAPIZ_SKIN_IDS, type TapizSkinId } from "@tapizlabs/ui";

export const themeModeSchema = z.enum(["light", "dark", "auto"]);
export type ThemeMode = z.infer<typeof themeModeSchema>;

/** Resolved theme actually applied to the DOM - "auto" always resolves to one of these. */
export const themeSchema = z.enum(["light", "dark"]);
export type Theme = z.infer<typeof themeSchema>;

export const skinSchema = z.enum(TAPIZ_SKIN_IDS);
export type Skin = TapizSkinId;

export type ThemeContextType = {
  /** Resolved theme actually applied to the DOM ("auto" mode resolves to one of these). */
  theme: Theme;
  /** User's stored preference, including "auto" - drives the appearance settings UI. */
  themeMode: ThemeMode;
  /** Sets an explicit light/dark theme (used by toggle buttons) and clears "auto" mode. */
  setTheme: (theme: Theme) => void;
  /** Sets the mode, including "auto" (follow system preference). */
  setThemeMode: (mode: ThemeMode) => void;
  skin: Skin;
  setSkin: (skin: Skin) => void;
};
