import type { Langs } from "./types";

export function localizedText(original: string, translations: Langs, lang: string): string {
  return translations[lang as keyof Langs] || original;
}
