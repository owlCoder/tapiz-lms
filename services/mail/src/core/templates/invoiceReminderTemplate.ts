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
import {
  formatLongDate,
  formatMinorAmount,
  messagesFor,
  pluralize,
  type EmailLocale,
  type EmailMessages,
} from "../i18n";
import { BRAND } from "../brand";

export interface InvoiceReminderData {
  number: string;
  buyerName?: string | null;
  totalMinor: number;
  currency: string;
  dueDate?: string | null;
  /** How many days the invoice is past its due date. */
  daysOverdue: number;
  /** 1-based reminder number; tone escalates with it. */
  stage: number;
}

/**
 * Tone by stage. The first notice assumes the invoice was simply missed; only the last one
 * mentions consequences, because leading with a threat over a week-old invoice reads badly and
 * most late payments are oversights.
 */
function stageCopy(
  stage: number,
  daysOverdue: number,
  t: EmailMessages,
  locale: EmailLocale,
): { badge: string; lead: string; warning: string } {
  // `Intl.PluralRules`, not `=== 1`: Serbian needs `1 dan` / `2 dana` / `21 dan`.
  const daysPhrase = pluralize(daysOverdue, t.common.days, locale);
  const copy =
    stage <= 1 ? t.invoiceReminder.stage1 : stage === 2 ? t.invoiceReminder.stage2 : t.invoiceReminder.stage3;
  return { badge: copy.badge, lead: copy.lead(daysPhrase), warning: copy.warning };
}

function dueDateLabel(value: string | null | undefined, t: EmailMessages, locale: EmailLocale): string {
  if (!value) return t.invoiceReminder.noDate;
  return formatLongDate(value, locale) ?? t.invoiceReminder.noDate;
}

export function invoiceReminderTemplate(
  data: InvoiceReminderData,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const copy = stageCopy(data.stage, data.daysOverdue, t, locale);
  // `buyerName` is a company or person name — placed, never translated.
  const greeting = data.buyerName ? t.common.greetingNamed(data.buyerName) : t.common.greetingFormal;

  return (
    emailDocumentOpen(t.invoiceReminder.documentTitle(data.number, appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${t.invoiceReminder.headerTitle}`,
      copy.badge,
      LIGHT.warning,
      LIGHT.warningSoft,
      LIGHT.warning,
    ) +
    emailContentOpen() +
    emailGreeting(greeting) +
    emailInstruction(copy.lead, LIGHT.warning) +
    /* html */ `
      <div style="background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;padding:18px 20px;margin:20px 0 24px;">
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">${t.invoiceReminder.invoiceLabel}</div>
        <div style="font-size:15px;color:${LIGHT.textPrimary};margin-bottom:14px;">${data.number}</div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">${t.invoiceReminder.amountLabel}</div>
        <div style="font-size:22px;font-weight:700;color:${LIGHT.primary};margin-bottom:14px;">${formatMinorAmount(data.totalMinor, data.currency, locale)}</div>
        <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;font-weight:700;color:${LIGHT.textSecondary};margin-bottom:4px;">${t.invoiceReminder.dueDateLabel}</div>
        <div style="font-size:15px;color:${LIGHT.textPrimary};">${dueDateLabel(data.dueDate, t, locale)}</div>
      </div>
    ` +
    emailWarning(copy.warning) +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function invoiceReminderText(
  data: InvoiceReminderData,
  appName = BRAND.product,
  locale: EmailLocale = "sr",
): string {
  const t = messagesFor(locale);
  const copy = stageCopy(data.stage, data.daysOverdue, t, locale);
  return [
    data.buyerName ? t.common.greetingNamed(data.buyerName) : t.common.greetingFormal,
    "",
    copy.lead,
    "",
    t.invoiceReminder.textInvoice(data.number),
    t.invoiceReminder.textAmount(formatMinorAmount(data.totalMinor, data.currency, locale)),
    t.invoiceReminder.textDueDate(dueDateLabel(data.dueDate, t, locale)),
    "",
    copy.warning,
    "",
    appName,
  ].join("\n");
}
