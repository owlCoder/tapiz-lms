// Context hook that exposes the current theme and a setter.
import { createContext, useContext } from "react";
import { ThemeContextType } from "../../contexts/ThemeContext";

export const ThemeContext = createContext<ThemeContextType>({ theme: "light", setTheme: () => {} });

export function useTheme() {
  return useContext(ThemeContext);
}
