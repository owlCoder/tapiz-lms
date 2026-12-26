import { LIGHT } from "../colors";
import {
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
  emailInstruction,
  emailWarning,
} from "../emailLayout";
import { formatDateTime, messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

export interface NewSignInDetails {
  /**
   * Display name of the role that signed in.
   *
   * Localized by the CALLER (the LMS knows the role and the recipient's language), so it is placed
   * verbatim like any other user data. Passing an English label with `locale: "fr"` produces a
   * French mail with an English role — that is the caller's contract to keep, not this template's.
   */
  roleLabel: string;
  signedInAt: string;
  device?: string | null;
  location?: string | null;
  method?: string | null;
}

function detailRows(details: NewSignInDetails, locale: EmailLocale): string {
  const t = messagesFor(locale);
  const unknown = t.common.unknown;
  const rows: Array<[string, string]> = [
    [t.newSignIn.rowTime, formatDateTime(details.signedInAt, locale) ?? unknown],
    [t.newSignIn.rowRole, details.roleLabel],
    [t.newSignIn.rowDevice, details.device || unknown],
    [t.newSignIn.rowLocation, details.location || unknown],
    [t.newSignIn.rowMethod, details.method || unknown],
  ];

  return /* html */ `
    <table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;border-collapse:collapse;background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:8px;margin:16px 0;">
      ${rows
        .map(
          ([label, value], i) => /* html */ `
        <tr${i > 0 ? ` style="border-top:1px solid ${LIGHT.border};"` : ""}>
          <td style="padding:10px 16px;font-size:12px;color:${LIGHT.textMuted};white-space:nowrap;">${label}</td>
          <td style="padding:10px 16px;font-size:13px;color:${LIGHT.textPrimary};font-weight:600;text-align:right;">${value}</td>
        </tr>`,
        )
        .join("")}
    </table>`;
}

/**
 * Sent when an account signs in from something its recent history has not seen (#159).
 *
 * The copy deliberately leads with "this was probably you". The common cause of this email is a new
 * phone or a browser reinstall, and an alarming subject line for a routine event trains people to
 * ignore the one that matters.
 */
export function newSignInTemplate(
  details: NewSignInDetails,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);

  return (
    emailDocumentOpen(t.newSignIn.documentTitle(appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.newSignIn.headerTitle}`,
      t.newSignIn.badge,
      LIGHT.primary,
      LIGHT.primarySoft,
      LIGHT.primarySoftBorder,
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingFormal) +
    emailInstruction(t.newSignIn.instruction) +
    detailRows(details, locale) +
    emailWarning(t.newSignIn.warning) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function newSignInText(details: NewSignInDetails, locale: EmailLocale = "sr"): string {
  const t = messagesFor(locale);
  const unknown = t.common.unknown;
  const sep = t.common.labelSeparator;
  return [
    t.common.greetingFormal,
    "",
    t.newSignIn.instruction,
    "",
    // Plaintext: the HTML table renders label and value in separate cells, so only this rendering
    // needs the locale's label separator.
    `${t.newSignIn.rowTime}${sep}${formatDateTime(details.signedInAt, locale) ?? unknown}`,
    `${t.newSignIn.rowRole}${sep}${details.roleLabel}`,
    `${t.newSignIn.rowDevice}${sep}${details.device || unknown}`,
    `${t.newSignIn.rowLocation}${sep}${details.location || unknown}`,
    `${t.newSignIn.rowMethod}${sep}${details.method || unknown}`,
    "",
    t.newSignIn.warning,
  ].join("\n");
}
