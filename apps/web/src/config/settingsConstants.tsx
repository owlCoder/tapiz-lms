import type { Section } from "../types/SettingsDialog";
import { User, RefreshCw, Info } from "../shared/components/icons";

export const NAV_SECTION_IDS: Section[] = ["account", "update", "about"];

export const NAV_ICONS: Record<Section, React.ReactNode> = {
  account: <User />,
  update:  <RefreshCw />,
  about:   <Info />,
};
