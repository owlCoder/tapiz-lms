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
import { formatLongDate, messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

/**
 * Plan names are product names, not words — `Starter`, `Pro` and `Institution` are the same in the
 * billing pages, the invoice and the app in every locale, so they are never translated.
 */
export function licensePlanLabel(plan: "starter" | "pro" | "institution"): string {
  if (plan === "institution") return "Institution";
  if (plan === "pro") return "Pro";
  return "Starter";
}

/**
 * Renders an expiry date, or the locale's "no expiry" phrase when there is none or the value does
 * not parse. Shared with `licenseExpiryReminderTemplate` so both mails word a perpetual license the
 * same way.
 */
export function licenseExpiryLabel(expiresAt: string | null | undefined, locale: EmailLocale): string {
  const t = messagesFor(locale);
  if (!expiresAt) return t.license.noExpiry;
  return formatLongDate(expiresAt, locale) ?? t.license.noExpiry;
}

export function licenseKeyTemplate(
  key: string,
  plan: "starter" | "pro" | "institution",
  expiresAt?: string | null,
  isTrial = false,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const planLabel = licensePlanLabel(plan);
  const expiryLabel = licenseExpiryLabel(expiresAt, locale);
  const accent = `color:${LIGHT.primary};`;
  const badge = isTrial ? t.license.badgeTrial : t.license.badgeKey;
  const validityText = isTrial
    ? t.license.validityTrial(expiryLabel, accent)
    : expiresAt
      ? t.license.validityUntil(expiryLabel, accent)
      : t.license.validityNone;

  return (
    emailDocumentOpen(t.license.documentTitle(appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.license.headerTitle}`,
      badge,
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingUser) +
    emailInstruction(t.license.instruction(appName)) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:18px 20px 20px;text-align:center;margin:20px 0 24px;">
        <div style="display:inline-block;background:${LIGHT.primarySoft};border:1px solid ${LIGHT.primarySoftBorder};border-radius:999px;padding:4px 10px;font-size:10px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.primary};">${t.license.keyLabel}</div>
        <div style="font-family:'SF Mono','Fira Code','Courier New',monospace;font-size:24px;font-weight:700;letter-spacing:2px;color:${LIGHT.primary};padding:18px 4px 10px;word-break:break-word;text-align:center;">${key}</div>
      </div>

      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:12px 16px;margin:20px 0;font-size:13px;color:${LIGHT.textSecondary};">
        <div style="margin:4px 0;">${t.license.planLabel}${t.common.labelSeparator}<strong style="color:${LIGHT.primary};">${planLabel}</strong></div>
        <div style="margin:4px 0;">${t.license.validityLabel}${t.common.labelSeparator}${validityText}</div>
      </div>

      <div style="text-align:center;margin:24px 0 10px;">
        <span style="display:inline-block;background:${LIGHT.accent};color:${LIGHT.textPrimary};border-radius:8px;padding:11px 20px;font-size:13px;font-weight:700;">${t.license.cta}</span>
      </div>
    ` +
    emailWarning(t.license.warning) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function licenseKeyText(
  key: string,
  plan: "starter" | "pro" | "institution",
  expiresAt?: string | null,
  isTrial = false,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingUser,
    "",
    t.license.textLead(appName),
    t.license.textPlan(licensePlanLabel(plan)),
    t.license.textExpiry(licenseExpiryLabel(expiresAt, locale)),
    isTrial ? t.license.textTypeTrial : t.license.textTypeLicense,
    "",
    key,
    "",
    t.license.textActivate,
    t.license.textIgnore,
  ].join("\n");
}
