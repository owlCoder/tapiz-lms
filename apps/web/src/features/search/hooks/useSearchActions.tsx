import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Languages, LogOut, Monitor, Moon, Sun } from "@tapizlabs/ui";
import { useTheme } from "../../../shared/hooks/useTheme";
import { useAuth } from "../../auth/hooks/useAuth";
import type { SearchItem } from "../models/search";

const LANGUAGES = ["sr", "sr-Cyrl", "en", "fr", "hu"];
const THEMES = [
  { mode: "light", key: "themeLight", icon: <Sun size={16} /> },
  { mode: "dark", key: "themeDark", icon: <Moon size={16} /> },
  { mode: "auto", key: "themeAuto", icon: <Monitor size={16} /> },
] as const;

/**
 * Entries that do something instead of navigating. Only actions that are global, instant and
 * reversible belong here: there is no confirmation step.
 */
export function useSearchActions(): SearchItem[] {
  const { t, i18n } = useTranslation("common");
  const { themeMode, setThemeMode } = useTheme();
  const { logout, isAuthenticated } = useAuth();

  return useMemo(() => {
    const action = (id: string, label: string, icon: SearchItem["icon"], run: () => void): SearchItem =>
      ({ id, kind: "action", label, icon, run });
    return [
      // Only the modes you are not in, so each entry states what will happen.
      ...THEMES.filter((theme) => theme.mode !== themeMode).map((theme) =>
        action(`theme-${theme.mode}`, t(`commandPalette.commands.${theme.key}`), theme.icon, () => setThemeMode(theme.mode))),
      ...LANGUAGES.filter((language) => language !== i18n.language).map((language) =>
        action(`lang-${language}`, t(`commandPalette.commands.language.${language}`), <Languages size={16} />, () => void i18n.changeLanguage(language))),
      ...(isAuthenticated ? [action("logout", t("commandPalette.commands.logout"), <LogOut size={16} />, logout)] : []),
    ];
  }, [t, i18n, themeMode, setThemeMode, isAuthenticated, logout]);
}
