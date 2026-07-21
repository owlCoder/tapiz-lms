import type { Section } from "../types/SettingsDialog";
import { User, Info, Palette, Globe, HelpCircle, Eye, Bell } from "@tapizlabs/ui";

export const NAV_SECTION_IDS: Section[] = ["account", "appearance", "notifications", "accessibility", "language", "guide", "about"];

export const NAV_ICONS: Record<Section, React.ReactNode> = {
  account: <User size={15} />,
  appearance: <Palette size={15} />,
  notifications: <Bell size={15} />,
  accessibility: <Eye size={15} />,
  language: <Globe size={15} />,
  guide: <HelpCircle size={15} />,
  about: <Info size={15} />,
};
