import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useTheme } from "../../../shared/hooks/useTheme";
import { useAuth } from "../../auth/hooks/useAuth";
import type { SearchResult } from "./useSearch";

/**
 * Command entries for the palette (#110): results that *do* something instead of navigating.
 *
 * Scope is deliberately limited to actions that are global, instant, and reversible — theme,
 * language, sign out. A destructive or context-dependent action does not belong here: the palette
 * gives no confirmation step and no indication of what it would apply to.
 */
export function useCommands(query: string): SearchResult[] {
  const { t, i18n } = useTranslation("common");
  const { themeMode, setThemeMode } = useTheme();
  const { logout, isAuthenticated } = useAuth();

  return useMemo(() => {
    const commands: SearchResult[] = [];
    const group = t("commandPalette.commandsGroup");

    // Offers the mode you are not in, so the entry always states what will happen.
    if (themeMode !== "dark") {
      commands.push({
        id: "theme-dark",
        label: t("commandPalette.commands.themeDark"),
        to: "",
        group,
        run: () => setThemeMode("dark"),
      });
    }
    if (themeMode !== "light") {
      commands.push({
        id: "theme-light",
        label: t("commandPalette.commands.themeLight"),
        to: "",
        group,
        run: () => setThemeMode("light"),
      });
    }
    if (themeMode !== "auto") {
      commands.push({
        id: "theme-auto",
        label: t("commandPalette.commands.themeAuto"),
        to: "",
        group,
        run: () => setThemeMode("auto"),
      });
    }

    for (const lng of ["sr", "sr-Cyrl", "en", "fr", "hu"]) {
      if (i18n.language === lng) continue;
      commands.push({
        id: `lang-${lng}`,
        label: t(`commandPalette.commands.language.${lng}`),
        to: "",
        group,
        run: () => void i18n.changeLanguage(lng),
      });
    }

    if (isAuthenticated) {
      commands.push({
        id: "logout",
        label: t("commandPalette.commands.logout"),
        to: "",
        group,
        run: logout,
      });
    }

    const q = query.trim().toLowerCase();
    // Commands are offered only while searching: an unfiltered palette should open on the user's
    // own recent destinations, not on a wall of settings toggles.
    if (!q) return [];
    return commands.filter((command) => command.label.toLowerCase().includes(q));
  }, [query, t, i18n, themeMode, setThemeMode, isAuthenticated, logout]);
}
