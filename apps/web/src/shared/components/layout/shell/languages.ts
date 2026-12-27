import type { Language } from "../../../hooks/useLanguage";

/** Each language under its own name, so it can be found whatever is selected. */
export const LANGUAGES: { id: Language; name: string }[] = [
  { id: "sr", name: "Srpski" },
  { id: "sr-Cyrl", name: "Српски" },
  { id: "en", name: "English" },
  { id: "hu", name: "Magyar" },
  { id: "fr", name: "Français" },
];
