import { createContext } from "react";
import type { Lang } from "../i18n/languageSchema";

export type Language = Lang;

export interface LanguageContextValue {
  language: Language;
  setLanguage: (lang: Language) => void;
}

export const LanguageContext = createContext<LanguageContextValue | undefined>(undefined);
