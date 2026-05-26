import { LOCALE_MAP } from "./constants";

export function formatChangelogDate(iso: string, lang: string) {
  const locale = LOCALE_MAP[lang] ?? "sr-Latn-RS";
  return new Date(iso).toLocaleDateString(locale, { year: "numeric", month: "long", day: "numeric" });
}
