import type { Section } from "../types/SettingsDialog";
import { User, RefreshCw, Info } from "@tapizlabs/ui";

export const NAV_SECTION_IDS: Section[] = ["account", "update", "about"];

export const NAV_ICONS: Record<Section, React.ReactNode> = {
  account: <User size={13} />,
  update:  <RefreshCw size={13} />,
  about:   <Info size={13} />,
};

