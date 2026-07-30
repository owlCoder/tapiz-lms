import { EMAIL_LOCALES, resolveEmailLocale, type EmailLocale } from "../emailLayout";
import { messagesSr, type EmailMessages } from "./messages.sr";
import { messagesSrCyrl } from "./messages.srCyrl";
import { messagesEn } from "./messages.en";
import { messagesHu } from "./messages.hu";
import { messagesFr } from "./messages.fr";

export type { EmailMessages } from "./messages.sr";
export { EMAIL_LOCALES, resolveEmailLocale, type EmailLocale } from "../emailLayout";
export * from "./format";

const CATALOGUES: Record<EmailLocale, EmailMessages> = {
  sr: messagesSr,
  "sr-Cyrl": messagesSrCyrl,
  en: messagesEn,
  hu: messagesHu,
  fr: messagesFr,
};

/**
 * Message catalogue for a locale that has already been validated.
 *
 * Routes call `resolveEmailLocale` on the request body first, so anything reaching here is one of
 * the five. Templates take the resolved `EmailLocale` rather than the raw request value precisely so
 * the fallback happens once, at the edge.
 */
export function messagesFor(locale: EmailLocale): EmailMessages {
  return CATALOGUES[locale];
}

/** Resolve an untrusted value and hand back its catalogue in one step. */
export function localeAndMessages(value: unknown): { locale: EmailLocale; t: EmailMessages } {
  const locale = resolveEmailLocale(value);
  return { locale, t: messagesFor(locale) };
}

/** Every supported locale, for tests and the gallery generator. */
export const ALL_EMAIL_LOCALES = EMAIL_LOCALES;
