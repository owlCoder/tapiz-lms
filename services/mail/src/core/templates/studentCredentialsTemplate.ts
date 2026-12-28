import { LIGHT } from "../colors";
import {
  emailButton,
  emailContentClose,
  emailContentOpen,
  emailDetails,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
  emailInstruction,
  emailLinkFallback,
  emailWarning,
  escapeHtml,
} from "../emailLayout";
import { messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

/** Days a one-time set-password link stays valid. Mirrors the TTL the LMS applies when issuing it. */
const LINK_TTL_DAYS = 7;

export interface StudentCredentials {
  firstName: string;
  email: string;
  /** One-time set-password URL. Callers resolve `setPasswordLink ?? temporaryPassword` first. */
  setPasswordLink: string;
}

/**
 * Welcome mail for an account created on the student's behalf (roster import).
 *
 * The student never chose a password, so the mail leads with what the account is and who made it,
 * then hands over a one-time link they use to set their own password — otherwise it reads like a
 * phishing attempt.
 */
export function studentCredentialsTemplate(
  credentials: StudentCredentials,
  loginUrl: string,
  facultyName?: string | null,
  appName = BRAND.product,
  logoUrl?: string | null,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  // `facultyName` is an institution name — placed as sent, never translated.
  const openedBy = facultyName
    ? t.studentCredentials.openedByFaculty(escapeHtml(facultyName))
    : t.studentCredentials.openedByInstitution;

  return (
    emailDocumentOpen(t.studentCredentials.documentTitle(appName)) +
    emailHeader(t.studentCredentials.headerTitle, t.studentCredentials.badge) +
    emailContentOpen() +
    emailGreeting(t.common.greetingNamed(credentials.firstName)) +
    emailInstruction(`${openedBy} ${t.studentCredentials.instructionTail}`) +
    emailDetails([{ label: t.studentCredentials.usernameLabel, value: credentials.email }]) +
    emailButton(credentials.setPasswordLink, t.studentCredentials.button) +
    emailLinkFallback(credentials.setPasswordLink, t.common.linkFallback) +
    emailWarning(
      t.studentCredentials.warning(LINK_TTL_DAYS, escapeHtml(loginUrl), `color:${LIGHT.primary};`),
    ) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function studentCredentialsText(
  credentials: StudentCredentials,
  loginUrl: string,
  facultyName?: string | null,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingNamed(credentials.firstName),
    "",
    facultyName
      ? t.studentCredentials.textOpenedByFaculty(appName, facultyName)
      : t.studentCredentials.textOpenedByInstitution(appName),
    "",
    t.studentCredentials.textUsername(credentials.email),
    "",
    t.studentCredentials.textLinkIntro,
    // The URL gets a line of its own so mail clients autolink it without swallowing punctuation.
    credentials.setPasswordLink,
    "",
    t.studentCredentials.textWarning(LINK_TTL_DAYS),
    t.studentCredentials.textExpiredHint(loginUrl),
  ].join("\n");
}
