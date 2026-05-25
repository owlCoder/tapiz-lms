import type { Langs, Severity, Status } from "./types";

export const LANG_LABELS: Record<keyof Langs, string> = {
  en: "English",
  fr: "Français",
  hu: "Magyar",
  "sr-Cyrl": "Српски (ћирилица)",
};

export const LANGS = Object.keys(LANG_LABELS) as (keyof Langs)[];

export const SEV_COLOR: Record<Severity, string> = {
  minor: "#BA7517",
  major: "#D4537E",
  critical: "#D4537E",
};

export const STA_COLOR: Record<Status, string> = {
  investigating: "#BA7517",
  identified: "#BA7517",
  monitoring: "#378ADD",
  resolved: "#1D9E75",
};
