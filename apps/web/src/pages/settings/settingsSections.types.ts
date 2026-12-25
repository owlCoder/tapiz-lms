import type { ReactNode } from "react";

export type SettingsSection =
  | "account"
  | "security"
  | "appearance"
  | "notifications"
  | "accessibility"
  | "language"
  | "guide"
  | "about";

export const SETTINGS_SECTION_IDS: SettingsSection[] = [
  "account",
  "security",
  "appearance",
  "notifications",
  "accessibility",
  "language",
  "guide",
  "about",
];

export interface SettingsSectionDefinition {
  id: SettingsSection;
  label: string;
  description: string;
  icon: ReactNode;
  content: ReactNode;
}

export interface SettingsSectionGroup {
  key: string;
  label: string;
  sections: SettingsSectionDefinition[];
}

export function isSettingsSection(value: string | null): value is SettingsSection {
  return value !== null && SETTINGS_SECTION_IDS.includes(value as SettingsSection);
}
