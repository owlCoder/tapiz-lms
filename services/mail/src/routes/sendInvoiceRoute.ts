import { Hono } from "hono";
import { invoiceTemplate, invoiceText } from "../core/templates/invoiceEmailTemplate";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import type { EmailLocale } from "../core/emailLayout";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

interface SendInvoiceBody {
  to: string;
  number: string;
  buyerName: string;
  totalMinor: number;
  currency: string;
  dueDate?: string | null;
  isCreditNote?: boolean;
  pdfBase64: string;
  appName?: string;
  /**
   * Recipient's language. Optional and additive: omitting it renders the mail in `sr`, so callers
   * that predate this field keep working unchanged. An unrecognised value falls back the same way.
   */
  locale?: EmailLocale;
}

export const sendInvoiceRouter = new Hono();

sendInvoiceRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendInvoiceBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, number, buyerName, totalMinor, currency, dueDate, isCreditNote, pdfBase64, appName } = body;

  if (!to || !number || !pdfBase64 || typeof totalMinor !== "number" || !currency) {
    return c.json({ error: "Missing required fields", details: "to, number, pdfBase64, totalMinor, currency are required" }, 400);
  }
  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);
  const docLabel = isCreditNote ? t.invoice.docLabelCreditNote : t.invoice.docLabelInvoice;
  const pdfBuffer = Buffer.from(pdfBase64, "base64");

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.invoice.subject(name, docLabel, number),
    html: invoiceTemplate({
      number,
      buyerName: buyerName ?? to,
      totalMinor,
      currency,
      dueDate,
      isCreditNote,
      appName: name,
      locale,
    }),
    text: invoiceText({ number, totalMinor, currency, dueDate, isCreditNote, locale }),
    successMessage: "Invoice sent successfully",
    logLabel: "Invoice email sent",
    attachments: [{
      // Filename follows the locale too, so a French customer does not file a `faktura-*.pdf`.
      filename: `${isCreditNote ? t.invoice.fileNameCreditNote : t.invoice.fileNameInvoice}-${number}.pdf`,
      content: pdfBuffer,
      contentType: "application/pdf",
    }],
  });
});
