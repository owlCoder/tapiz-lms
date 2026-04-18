/**
 * @deprecated
 * Fix #2 / Fix #12 — this file has been split:
 *   - Pure data    → src/config/settingsConfig.ts
 *   - JSX previews → src/components/settings/ThemePreview.tsx
 *
 * Re-exports kept temporarily so existing imports don't break.
 * Migrate callers to the new paths and delete this file.
 */
import type { Section } from "../types/SettingsDialog";
import {
  Brush, User, RefreshCw, Info, Sun, Moon,
} from "../components/icons";
import { ThemePreview } from "../components/settings/ThemePreview";

// JSX element lookup — bracket-access JSX (e.g. <Icon[name] />) is not valid syntax.
const iconMap = { Brush: <Brush />, User: <User />, RefreshCw: <RefreshCw />, Info: <Info />, Sun: <Sun />, Moon: <Moon /> } as const;
type IconName = keyof typeof iconMap;

export const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "appearance", label: "Izgled",     icon: iconMap.Brush     },
  { id: "account",    label: "Nalog",      icon: iconMap.User      },
  { id: "update",     label: "Ažuriranja", icon: iconMap.RefreshCw },
  { id: "about",      label: "Info",       icon: iconMap.Info      },
];

export const THEMES = [
  {
    id: "light" as const,
    label: "Svetla",
    desc: "Podrazumevano",
    icon: iconMap.Sun,
    preview: <ThemePreview theme="light" />,
  },
  {
    id: "dark" as const,
    label: "Tamna",
    desc: "Tamni režim rada",
    icon: iconMap.Moon,
    preview: <ThemePreview theme="dark" />,
  },
];

export const TITLES: Record<Section, { label: string; icon: React.ReactNode }> = {
  appearance: { label: "Izgled",                   icon: iconMap.Brush     },
  account:    { label: "Nalog",                    icon: iconMap.User      },
  update:     { label: "Ažuriranja",               icon: iconMap.RefreshCw },
  about:      { label: "Informacije o aplikaciji", icon: iconMap.Info      },
};

// Suppress unused variable warning on the type
void (null as unknown as IconName);
