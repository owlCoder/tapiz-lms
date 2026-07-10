import { z } from "zod";
import { TAPIZ_SKIN_IDS, type TapizSkinId } from "@tapizlabs/ui";

export const themeSchema = z.enum(["light", "dark"]);
export type Theme = z.infer<typeof themeSchema>;

export const skinSchema = z.enum(TAPIZ_SKIN_IDS);
export type Skin = TapizSkinId;

export type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  skin: Skin;
  setSkin: (skin: Skin) => void;
};
