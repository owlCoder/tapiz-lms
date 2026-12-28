import type { EmailLocale } from "../emailLayout";

/**
 * Locale-aware formatting for the parts of an email that are data, not copy: dates, times, money
 * and the day counts that reminder templates put in a sentence.
 *
 * These live apart from the message catalogue because they are not translations — they are the same
 * value rendered under a different set of conventions, and getting them wrong is what makes a
 * translated email still read as foreign (a French recipient seeing `31.12.2026.` or a Hungarian one
 * seeing `1.234,00 RSD`).
 */

/**
 * BCP-47 tag `Intl` is actually given, per email locale.
 *
 * `sr` in this service means Serbian in Latin script — the app's default — so it maps to `sr-Latn-RS`
 * rather than plain `sr`, whose default script in CLDR is Cyrillic. Getting this wrong would render
 * month names in the wrong script for the majority of recipients.
 */
const INTL_TAG: Record<EmailLocale, string> = {
  sr: "sr-Latn-RS",
  "sr-Cyrl": "sr-Cyrl-RS",
  en: "en-GB",
  hu: "hu-HU",
  fr: "fr-FR",
};

/**
 * Timezone every date in an email is rendered in.
 *
 * Recipients are in one country, and a mail client shows no timezone chrome to disambiguate — a
 * deadline printed in UTC would silently be an hour or two off the one shown in the app.
 */
const TIMEZONE = "Europe/Belgrade";

export function intlTag(locale: EmailLocale): string {
  return INTL_TAG[locale];
}

function toDate(value: string | Date): Date | null {
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Long date, e.g. `31. decembar 2026.` / `31 December 2026` / `2026. december 31.`. */
export function formatLongDate(value: string | Date, locale: EmailLocale): string | null {
  const date = toDate(value);
  if (!date) return null;
  return new Intl.DateTimeFormat(intlTag(locale), { dateStyle: "long", timeZone: TIMEZONE }).format(date);
}

/** Numeric date, e.g. `31.12.2026.` / `31/12/2026`. Used where space is tight. */
export function formatShortDate(value: string | Date, locale: EmailLocale): string | null {
  const date = toDate(value);
  if (!date) return null;
  return new Intl.DateTimeFormat(intlTag(locale), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TIMEZONE,
  }).format(date);
}

/** Time of day, e.g. `14:30`. */
export function formatTime(value: string | Date, locale: EmailLocale): string | null {
  const date = toDate(value);
  if (!date) return null;
  return new Intl.DateTimeFormat(intlTag(locale), {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TIMEZONE,
  }).format(date);
}

/** Date and time together, e.g. `31. decembar 2026. 14:30`. */
export function formatDateTime(value: string | Date, locale: EmailLocale): string | null {
  const date = toDate(value);
  if (!date) return null;
  return new Intl.DateTimeFormat(intlTag(locale), {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: TIMEZONE,
  }).format(date);
}

/**
 * Day + month + time, the compact form a digest uses for an approaching deadline.
 *
 * `atWord` is the locale's "at" joiner. Hungarian has no such word — it marks the time with the
 * `-kor` suffix glued to the numeral (`14:30-kor`), so a locale supplies it with a leading hyphen
 * and it is appended rather than inserted. Any other locale gets the usual `dd.mm. <word> HH:MM`.
 */
export function formatDayMonthTime(value: string | Date, locale: EmailLocale, atWord: string): string | null {
  const date = toDate(value);
  if (!date) return null;
  const dayMonth = new Intl.DateTimeFormat(intlTag(locale), {
    day: "2-digit",
    month: "2-digit",
    timeZone: TIMEZONE,
  }).format(date);
  const time = formatTime(date, locale) ?? "";
  return atWord.startsWith("-") ? `${dayMonth} ${time}${atWord}` : `${dayMonth} ${atWord} ${time}`;
}

/**
 * Amount held in minor units, rendered with the currency code.
 *
 * Deliberately not `style: "currency"`: that would resolve `RSD` to a localized symbol and reorder
 * it per locale, and these amounts appear on invoices next to a PDF that always prints the ISO code.
 * The number itself still follows the locale's grouping and decimal separators, which is the part a
 * recipient actually reads.
 */
export function formatMinorAmount(minorValue: number, currency: string, locale: EmailLocale): string {
  const negative = minorValue < 0;
  const amount = Math.abs(minorValue) / 100;
  const formatted = new Intl.NumberFormat(intlTag(locale), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${negative ? "-" : ""}${formatted} ${currency}`;
}

/**
 * Picks the plural form for `count` under the locale's own plural rules.
 *
 * Serbian and Hungarian do not share English's two-form split: Serbian has `one`/`few`/`other`
 * (1 dan, 2 dana, 5 dana), so hardcoding `count === 1 ? "dan" : "dana"` — which the reminder
 * templates used to do — is wrong for 22, 33 and so on. `Intl.PluralRules` knows each locale's real
 * categories; the catalogue only has to supply the forms that locale uses.
 */
export type PluralForms = Partial<Record<Intl.LDMLPluralRule, string>> & { other: string };

export function plural(count: number, forms: PluralForms, locale: EmailLocale): string {
  const category = new Intl.PluralRules(intlTag(locale)).select(count);
  return forms[category] ?? forms.other;
}

/** `plural`, with the count itself prepended — the common case in a sentence. */
export function pluralize(count: number, forms: PluralForms, locale: EmailLocale): string {
  return `${count} ${plural(count, forms, locale)}`;
}
