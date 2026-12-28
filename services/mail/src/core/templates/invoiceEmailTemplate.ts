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
} from "../emailLayout";
import { formatLongDate, formatMinorAmount, messagesFor, type EmailLocale } from "../i18n";
import { BRAND } from "../brand";

export function invoiceTemplate(
  options: {
    number: string;
    buyerName: string;
    totalMinor: number;
    currency: string;
    dueDate?: string | null;
    isCreditNote?: boolean;
    appName?: string;
    locale?: EmailLocale;
  },
): string {
  const {
    number,
    buyerName,
    totalMinor,
    currency,
    dueDate,
    isCreditNote,
    appName = BRAND.product,
    locale = "sr",
  } = options;
  const t = messagesFor(locale);
  const docLabel = isCreditNote ? t.invoice.docLabelCreditNote : t.invoice.docLabelInvoice;
  const total = formatMinorAmount(totalMinor, currency, locale);
  // Was previously printed as sent by the caller; now formatted so a French recipient does not get a
  // Serbian-shaped date next to French copy.
  const dueDateLabel = dueDate ? formatLongDate(dueDate, locale) ?? dueDate : null;

  return (
    emailDocumentOpen(t.invoice.documentTitle(docLabel, number, appName)) +
    emailHeader(
      `<span style="color:${LIGHT.primary};">${appName}</span> · ${docLabel}`,
      t.invoice.badge(number),
    ) +
    emailContentOpen() +
    emailGreeting(t.common.greetingFormal) +
    emailInstruction(t.invoice.instruction(docLabel, number, buyerName)) +
    /* html */ `
      <table role="presentation" style="width:100%;border-collapse:separate;border-spacing:0;margin:20px 0 24px;background:${LIGHT.bgSurfaceMuted};border:1px solid ${LIGHT.border};border-radius:12px;">
        <tr>
          <td style="padding:16px 18px;font-size:13px;color:${LIGHT.textMuted};">${isCreditNote ? t.invoice.amountCredited : t.invoice.amountDue}</td>
          <td style="padding:16px 18px;font-size:20px;font-weight:700;text-align:right;color:${LIGHT.primary};">${total}</td>
        </tr>
        ${dueDateLabel ? `<tr><td style="padding:13px 18px;border-top:1px solid ${LIGHT.border};font-size:13px;color:${LIGHT.textMuted};">${t.invoice.dueDateLabel}</td><td style="padding:13px 18px;border-top:1px solid ${LIGHT.border};font-size:13px;font-weight:600;text-align:right;color:${LIGHT.textSecondary};">${dueDateLabel}</td></tr>` : ""}
      </table>
      <p style="font-size:13px;line-height:1.6;color:${LIGHT.textMuted};margin:16px 0 0;">
        ${t.invoice.officialNote}
      </p>
    ` +
    emailContentClose() +
    emailFooter(appName, t.footer) +
    emailDocumentClose()
  );
}

export function invoiceText(options: {
  number: string;
  totalMinor: number;
  currency: string;
  dueDate?: string | null;
  isCreditNote?: boolean;
  locale?: EmailLocale;
}): string {
  const { number, totalMinor, currency, dueDate, isCreditNote, locale = "sr" } = options;
  const t = messagesFor(locale);
  const docLabel = isCreditNote ? t.invoice.docLabelCreditNote : t.invoice.docLabelInvoice;
  const dueDateLabel = dueDate ? formatLongDate(dueDate, locale) ?? dueDate : null;

  return [
    t.common.greetingFormal,
    "",
    t.invoice.textAttached(docLabel, number),
    t.invoice.textAmount(
      isCreditNote ? t.invoice.amountCredited : t.invoice.amountDue,
      formatMinorAmount(totalMinor, currency, locale),
    ),
    dueDateLabel ? t.invoice.textDueDate(dueDateLabel) : "",
    "",
    t.invoice.textOfficialNote,
  ]
    .filter(Boolean)
    .join("\n");
}
