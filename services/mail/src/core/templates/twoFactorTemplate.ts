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
import { messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

/** Minutes a 2FA code stays valid. Mirrors the TTL the LMS applies when issuing it. */
const CODE_TTL_MINUTES = 15;

export function twoFactorTemplate(code: string, appName = BRAND.product, locale: EmailLocale = "sr"): string {
  const t = messagesFor(locale);
  const accent = `color:${LIGHT.primary};`;

  return (
    emailDocumentOpen(t.twoFactor.documentTitle(appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.twoFactor.headerTitle}`,
      t.twoFactor.badge,
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingUser) +
    emailInstruction(t.twoFactor.instruction) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:8px 20px 16px;text-align:center;margin:20px 0 24px;">
        <div style="font-family:'SF Mono','Fira Code','Courier New',monospace;font-size:44px;font-weight:700;letter-spacing:12px;color:${LIGHT.primary};padding:16px 4px 8px;word-break:break-word;text-align:center;">${code}</div>
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:4px 10px;margin-top:8px;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.primary};">${t.twoFactor.codeLabel}</div>
      </div>

      <div style="text-align:center;">
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:7px 16px;font-size:12px;color:${LIGHT.textSecondary};margin:10px auto 0;">
          ${t.twoFactor.expiryNote(CODE_TTL_MINUTES, accent)}
        </div>
      </div>
    ` +
    emailWarning(t.twoFactor.warning(appName)) +
    /* html */ `<p style="font-size:12px;color:${LIGHT.textDisabled};margin-top:20px;text-align:center;">${t.twoFactor.ignoreNote}</p>` +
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
