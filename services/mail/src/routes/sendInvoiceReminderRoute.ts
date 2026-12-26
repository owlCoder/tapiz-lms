// src/routes/sendInvoiceReminderRoute.ts
import { Hono } from "hono";
import { invoiceReminderTemplate, invoiceReminderText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import type { SendInvoiceReminderBody } from "../models/SendInvoiceReminderBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

export const sendInvoiceReminderRouter = new Hono();

sendInvoiceReminderRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendInvoiceReminderBody>(c);
  if (!parsed.ok) return parsed.response;
  const { to, number, buyerName, totalMinor, currency, dueDate, daysOverdue, stage, appName } = parsed.body;

  if (!to || !number) {
    return c.json(
      { error: "Missing required fields", details: "to and number are required" },
      400,
    );
  }
  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }
  if (typeof totalMinor !== "number" || !Number.isFinite(totalMinor)) {
    return c.json({ error: "Invalid amount", details: "totalMinor must be a number" }, 400);
  }

  const name = appName ?? BRAND.product;
  const data = {
    number,
    buyerName,
    totalMinor,
    currency: currency || "RSD",
    dueDate,
    daysOverdue: Math.max(0, Math.trunc(daysOverdue ?? 0)),
    stage: Math.max(1, Math.trunc(stage ?? 1)),
  };

  const { locale, t } = localeAndMessages(parsed.body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.invoiceReminder.subject(name, number),
    html: invoiceReminderTemplate(data, name, locale),
    text: invoiceReminderText(data, name, locale),
    successMessage: "Invoice reminder sent successfully",
    logLabel: `Invoice reminder (stage ${data.stage}) sent`,
  });
});
