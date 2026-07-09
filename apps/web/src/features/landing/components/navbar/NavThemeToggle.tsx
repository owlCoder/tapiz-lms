import { Moon, Sun } from "@tapizlabs/ui";
import { useTheme } from "../../../../shared/hooks/useTheme";

export function NavThemeToggle({ label }: { label: string }) {
  const { theme, setTheme } = useTheme();

  const handleToggle = () => {
    const root = document.documentElement;
    root.classList.add("tapiz-theme-silent");
    setTheme(theme === "dark" ? "light" : "dark");
    window.setTimeout(() => root.classList.remove("tapiz-theme-silent"), 180);
  };

  return (
    <button type="button" onClick={handleToggle} aria-label={label} className="lp-icon-button">
      {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
    </button>
  );
}
