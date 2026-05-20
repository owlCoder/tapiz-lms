import { createContext } from "react";

export type Language = "sr" | "sr-Cyrl" | "en" | "hu" | "fr";

export interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);

