// Static nav items and section titles for the Settings dialog.
import type { Section } from "../types/SettingsDialog";
import { User, RefreshCw, Info } from "../shared/components/icons";

export const NAV_ITEMS: { id: Section; label: string; icon: React.ReactNode }[] = [
  { id: "account",    label: "Nalog",      icon: <User />      },
  { id: "update",     label: "Ažuriranja", icon: <RefreshCw /> },
  { id: "about",      label: "Info",       icon: <Info />      },
];

export const TITLES: Record<Section, { label: string; icon: React.ReactNode }> = {
  account:    { label: "Nalog",                    icon: <User />      },
  update:     { label: "Ažuriranja",               icon: <RefreshCw /> },
  about:      { label: "Informacije o aplikaciji", icon: <Info />      },
};