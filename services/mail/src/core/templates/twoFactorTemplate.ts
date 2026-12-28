import { LIGHT } from "../colors";
import {
  emailCode,
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
  emailInstruction,
  emailMuted,
  emailWarning,
} from "../emailLayout";
import { messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

/** Minutes a 2FA code stays valid. Mirrors the TTL the LMS applies when issuing it. */
const CODE_TTL_MINUTES = 15;

export function twoFactorTemplate(code: string, appName = BRAND.product, locale: EmailLocale = "sr"): string {
  const t = messagesFor(locale);
  const accent = `color:${LIGHT.primary};`;

  return (
    emailDocumentOpen(t.twoFactor.documentTitle(appName)) +
    emailHeader(t.twoFactor.headerTitle, t.twoFactor.badge) +
    emailContentOpen() +
    emailGreeting(t.common.greetingUser) +
    emailInstruction(t.twoFactor.instruction) +
    emailCode(code, t.twoFactor.codeLabel) +
    emailMuted(t.twoFactor.expiryNote(CODE_TTL_MINUTES, accent)) +
    emailWarning(t.twoFactor.warning(appName)) +
    emailMuted(t.twoFactor.ignoreNote) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function twoFactorText(code: string, appName = BRAND.product, locale: EmailLocale = "sr"): string {
  const t = messagesFor(locale);
  return [
    t.twoFactor.textCode(appName, code),
    "",
    t.twoFactor.textExpiry(CODE_TTL_MINUTES),
    t.twoFactor.textIgnore,
  ].join("\n");
}
