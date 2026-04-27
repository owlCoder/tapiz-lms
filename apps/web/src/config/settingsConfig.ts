/**
 * Fix #2 — settings navigation & theme data as pure data config.
 * JSX previews live in components/settings/ThemePreview.tsx.
 */
import type { Section } from "../types/SettingsDialog";

export const SETTINGS_NAV_ITEMS: { id: Section; label: string; iconName: string }[] = [
  { id: "appearance", label: "Izgled",      iconName: "Brush"      },
  { id: "account",    label: "Nalog",       iconName: "User"       },
  { id: "sessions",   label: "Sesije",      iconName: "Shield"     },
  { id: "update",     label: "Ažuriranja",  iconName: "RefreshCw"  },
  { id: "about",      label: "Info",        iconName: "Info"       },
];

export const SETTINGS_THEME_META: {
  id: "light" | "dark";
  label: string;
  desc: string;
  iconName: string;
}[] = [
  { id: "light", label: "Svetla", desc: "Podrazumevano", iconName: "Sun"  },
  { id: "dark",  label: "Tamna",  desc: "Tamni režim rada", iconName: "Moon" },
];

export const SETTINGS_SECTION_TITLES: Record<Section, { label: string; iconName: string }> = {
  appearance: { label: "Izgled",                   iconName: "Brush"     },
  account:    { label: "Nalog",                    iconName: "User"      },
  sessions:   { label: "Upravljanje sesijama",     iconName: "Shield"    },
  update:     { label: "Ažuriranja",               iconName: "RefreshCw" },
  about:      { label: "Informacije o aplikaciji", iconName: "Info"      },
};