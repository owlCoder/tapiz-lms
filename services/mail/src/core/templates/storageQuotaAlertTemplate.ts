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

export function storageQuotaAlertTemplate(
  scopeLabel: string,
  usedPct: number,
  state: "warning" | "exceeded",
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const exceeded = state === "exceeded";
  const badge = exceeded ? t.storageQuota.badgeExceeded : t.storageQuota.badgeWarning;
  const accent = exceeded ? LIGHT.danger : LIGHT.warning;
  const accentSoft = exceeded ? LIGHT.dangerSoft : LIGHT.warningSoft;
  const pct = Math.round(usedPct);

  return (
    emailDocumentOpen(`${badge} · ${appName}`) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.storageQuota.headerTitle}`,
      badge,
      accent,
      accentSoft,
      accent,
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingUser) +
    // The sentence is the same for both states — only the accent colour and the warning below differ.
    emailInstruction(t.storageQuota.instruction(scopeLabel, pct, `color:${accent};`), accent) +
    emailWarning(exceeded ? t.storageQuota.warningExceeded : t.storageQuota.warningApproaching) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function storageQuotaAlertText(
  scopeLabel: string,
  usedPct: number,
  state: "warning" | "exceeded",
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  return [
    t.common.greetingUser,
    "",
    t.storageQuota.textInstruction(scopeLabel, Math.round(usedPct)),
    state === "exceeded"
      ? t.storageQuota.textWarningExceeded
      : t.storageQuota.textWarningApproaching,
  ].join("\n");
}
