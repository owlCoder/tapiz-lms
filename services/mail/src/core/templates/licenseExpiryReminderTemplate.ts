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
import { messagesFor, pluralize, type EmailLocale } from "../i18n";
import { licenseExpiryLabel, licensePlanLabel } from "./licenseEmailTemplate";
import { BRAND } from "../brand";

export function licenseExpiryReminderTemplate(
  key: string,
  plan: "starter" | "pro" | "institution",
  expiresAt: string | null,
  daysUntilExpiry: number,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const planLabel = licensePlanLabel(plan);
  const expiryLabel = licenseExpiryLabel(expiresAt, locale);
  // `Intl.PluralRules`, not `=== 1`: Serbian needs `1 dan` / `2 dana` / `21 dan`.
  const daysPhrase = pluralize(daysUntilExpiry, t.common.days, locale);

  return (
    emailDocumentOpen(t.licenseExpiry.documentTitle(appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.licenseExpiry.headerTitle}`,
      t.licenseExpiry.badge,
      LIGHT.warning,
      LIGHT.warningSoft,
      LIGHT.warning,
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingUser) +
    emailInstruction(
      t.licenseExpiry.instruction(appName, daysPhrase, expiryLabel, `color:${LIGHT.primary};`),
      LIGHT.warning,
    ) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:12px 16px;margin:20px 0;font-size:13px;color:${LIGHT.textSecondary};">
        <div style="margin:4px 0;">${t.licenseExpiry.planLabel}${t.common.labelSeparator}<strong style="color:${LIGHT.primary};">${planLabel}</strong></div>
        <div style="margin:4px 0;">${t.licenseExpiry.keyLabel}${t.common.labelSeparator}<strong style="font-family:'SF Mono','Fira Code','Courier New',monospace;">${key}</strong></div>
      </div>
    ` +
    emailWarning(t.licenseExpiry.warning) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function licenseExpiryReminderText(
  key: string,
  plan: "starter" | "pro" | "institution",
  expiresAt: string | null,
  daysUntilExpiry: number,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingUser,
    "",
    t.licenseExpiry.textLead(appName, pluralize(daysUntilExpiry, t.common.days, locale)),
    t.licenseExpiry.textPlan(licensePlanLabel(plan)),
    t.licenseExpiry.textExpiry(licenseExpiryLabel(expiresAt, locale)),
    "",
    key,
    "",
    t.licenseExpiry.textWarning,
    t.licenseExpiry.textIgnore,
  ].join("\n");
}
