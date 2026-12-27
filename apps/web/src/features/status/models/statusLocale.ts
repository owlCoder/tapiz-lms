const LOCALES: Record<string, string> = { "sr-Cyrl": "sr-Cyrl-RS", hu: "hu-HU", fr: "fr-FR", en: "en-GB" };

/** The locale for dates on the status page; Serbian Latin is the default. */
export function statusLocale(language: string): string {
  return LOCALES[language] ?? "sr-Latn-RS";
}
