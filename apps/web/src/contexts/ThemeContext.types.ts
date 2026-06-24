import { z } from "zod";

export const themeSchema = z.enum(["light", "dark"]);
export type Theme = z.infer<typeof themeSchema>;

export type ThemeContextType = {
  theme: Theme;
  setTheme: (theme: Theme) => void;
};
