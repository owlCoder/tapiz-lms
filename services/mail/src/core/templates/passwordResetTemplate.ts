import { LIGHT } from "../colors";
import {
  emailButton,
  emailContentClose,
  emailContentOpen,
  emailDocumentClose,
  emailDocumentOpen,
  emailFooter,
  emailGreeting,
  emailHeader,
  emailInstruction,
  emailLinkFallback,
  emailWarning,
} from "../emailLayout";
import { messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

/** Minutes a reset link stays valid. Mirrors the TTL the LMS applies when issuing it. */
const LINK_TTL_MINUTES = 30;

export function passwordResetTemplate(
  link: string,
  appName = BRAND.product,
  logoUrl?: string | null,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);

  return (
    emailDocumentOpen(t.passwordReset.documentTitle(appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.passwordReset.headerTitle}`,
      t.passwordReset.badge,
      undefined,
      undefined,
      undefined,
      logoUrl,
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingUser) +
    emailInstruction(t.passwordReset.instruction) +
    emailButton(link, t.passwordReset.button) +
    /* html */ `
      <div style="text-align:left;margin-bottom:20px;">
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:7px 16px;font-size:12px;color:${LIGHT.textSecondary};">
          ${t.passwordReset.expiryNote(LINK_TTL_MINUTES, `color:${LIGHT.textPrimary};`)}
        </div>
      </div>
    ` +
    emailLinkFallback(link, t.common.linkFallback) +
    emailWarning(t.passwordReset.warning) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function passwordResetText(link: string, appName = BRAND.product, locale: EmailLocale = "sr"): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingUser,
    "",
    t.passwordReset.textLead(appName),
    t.passwordReset.textInstruction,
    "",
    link,
    "",
    t.passwordReset.textIgnore,
    t.passwordReset.textExpiry(LINK_TTL_MINUTES),
  ].join("\n");
}
