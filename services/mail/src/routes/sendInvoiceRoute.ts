import { Hono } from "hono";
import { invoiceTemplate } from "../core/templates/invoiceEmailTemplate";
import { EMAIL_REGEX } from "../core/constants";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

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
}

function fmtMinor(minorValue: number, currency: string): string {
  const abs = Math.abs(minorValue);
  return `${Math.floor(abs / 100).toLocaleString("de-DE")},${String(abs % 100).padStart(2, "0")} ${currency}`;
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

  const name = appName ?? "Tapiz Labs";
  const docLabel = isCreditNote ? "Knjižno odobrenje" : "Faktura";
  const pdfBuffer = Buffer.from(pdfBase64, "base64");

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `${name} — ${docLabel} ${number}`,
    html: invoiceTemplate({ number, buyerName: buyerName ?? to, totalMinor, currency, dueDate, isCreditNote, appName: name }),
    text: [
      "Poštovani,",
      "",
      `U prilogu se nalazi ${docLabel.toLowerCase()} ${number}.`,
      `${isCreditNote ? "Iznos odobrenja" : "Za uplatu"}: ${fmtMinor(totalMinor, currency)}`,
      dueDate ? `Rok plaćanja: ${dueDate}` : "",
      "",
      "Dokument u PDF prilogu je zvanični računovodstveni dokument.",
    ].filter(Boolean).join("\n"),
    successMessage: "Invoice sent successfully",
    logLabel: "Invoice email sent",
    attachments: [{
      filename: `${isCreditNote ? "knjizno-odobrenje" : "faktura"}-${number}.pdf`,
      content: pdfBuffer,
      contentType: "application/pdf",
    }],
  });
});
