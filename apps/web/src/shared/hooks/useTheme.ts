// Context hook that exposes the current theme and a setter.
import { createContext, useContext } from "react";
import type { ThemeContextType } from "../../contexts/ThemeContext.types";

export const ThemeContext = createContext<ThemeContextType>({
  theme: "light",
  themeMode: "light",
  setTheme: () => {},
  setThemeMode: () => {},
  skin: "default",
  setSkin: () => {},
});

export function useTheme() {
  return useContext(ThemeContext);
}
