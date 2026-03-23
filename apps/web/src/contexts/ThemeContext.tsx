import { useState, useEffect, ReactNode } from "react";
import { ThemeContext } from "../hooks/useTheme";

type Theme = "light" | "dark";

export interface ThemeContextType {
  theme: Theme;
  setTheme: (t: Theme) => void;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(() => {
    return (localStorage.getItem("ev-theme") as Theme) ?? "light";
  });

  const setTheme = (t: Theme) => {
    setThemeState(t);
    localStorage.setItem("ev-theme", t);
  };

  useEffect(() => {
    if (theme === "dark") {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}
