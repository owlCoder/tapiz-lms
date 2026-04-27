// Static nav items, theme options, and section titles for the Settings dialog.
import type { Section } from "../types/SettingsDialog";
import { Brush, User, RefreshCw, Info, Sun, Moon, Shield } from "../components/icons";
import { ThemePreview } from "../components/shared/settings/ThemePreview";

export const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "appearance", label: "Izgled",     icon: <Brush />     },
  { id: "account",    label: "Nalog",      icon: <User />      },
  { id: "sessions",   label: "Sesije",     icon: <Shield />    },
  { id: "update",     label: "Ažuriranja", icon: <RefreshCw /> },
  { id: "about",      label: "Info",       icon: <Info />      },
];

export const THEMES = [
  {
    id: "light" as const,
    label: "Svetla",
    desc: "Podrazumevano",
    icon: <Sun />,
    preview: <ThemePreview theme="light" />,
  },
  {
    id: "dark" as const,
    label: "Tamna",
    desc: "Tamni režim rada",
    icon: <Moon />,
    preview: <ThemePreview theme="dark" />,
  },
];

export const TITLES: Record<Section, { label: string; icon: React.ReactNode }> = {
  appearance: { label: "Izgled",                   icon: <Brush />     },
  account:    { label: "Nalog",                    icon: <User />      },
  sessions:   { label: "Upravljanje sesijama",     icon: <Shield />    },
  update:     { label: "Ažuriranja",               icon: <RefreshCw /> },
  about:      { label: "Informacije o aplikaciji", icon: <Info />      },
};
