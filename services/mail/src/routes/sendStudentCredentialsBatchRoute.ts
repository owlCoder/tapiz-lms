// src/routes/sendStudentCredentialsBatchRoute.ts
import { Hono } from "hono";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { studentCredentialsTemplate, studentCredentialsText } from "../core/emailTemplates";
import { EMAIL_REGEX, URL_REGEX } from "../core/constants";
import { getSmtpFrom, getTransporter } from "../core/mailer";
import type { SendStudentCredentialsBatchBody } from "../models/SendStudentCredentialsBatchBody";
import { parseJsonBody } from "../utils/requestBody";
import { smtpErrorMessage } from "../utils/smtpErrorUtil";

export const sendStudentCredentialsBatchRouter = new Hono();

/**
 * Upper bound on one batch. Exists because the whole batch is sent inside a single request: the
 * caller's roster import is chunked to this size so no invocation sits on SMTP indefinitely.
 */
const MAX_RECIPIENTS = 100;

sendStudentCredentialsBatchRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendStudentCredentialsBatchBody>(c);
  if (!parsed.ok) return parsed.response;
  const { recipients, loginUrl, facultyName, appName, logoUrl } = parsed.body;

  if (!Array.isArray(recipients) || recipients.length === 0) {
    return c.json(
      { error: "Missing required fields", details: "recipients must be a non-empty array" },
      400,
    );
  }
  if (recipients.length > MAX_RECIPIENTS) {
    return c.json(
      { error: "Too many recipients", details: `at most ${MAX_RECIPIENTS} per request` },
      400,
    );
  }
  if (!loginUrl || !URL_REGEX.test(loginUrl)) {
    return c.json({ error: "Invalid login URL" }, 400);
  }
  for (const recipient of recipients) {
    if (!recipient?.to || !EMAIL_REGEX.test(recipient.to)) {
      return c.json({ error: "Invalid email format", details: recipient?.to ?? "" }, 400);
    }
    if (!recipient.firstName || !recipient.temporaryPassword) {
      return c.json(
        { error: "Missing required fields", details: "firstName and temporaryPassword are required" },
        400,
      );
    }
  }

  const name = appName ?? "Tapiz Labs";
  const transporter = getTransporter();
  const from = `"${name}" <${getSmtpFrom()}>`;

  const failed: { to: string; error: string }[] = [];
  let sent = 0;

  /*
   * Sequential, not Promise.all: these go through one SMTP connection, and firing a hundred
   * concurrent sends at it is how the server starts refusing them. A slow batch is fine — the
   * caller already treats this as a background step.
   */
  for (const recipient of recipients) {
    const credentials = {
      firstName: recipient.firstName,
      email: recipient.to,
      temporaryPassword: recipient.temporaryPassword,
    };
    try {
      await transporter.sendMail({
        from,
        to: recipient.to,
        subject: `${name} — Podaci za prijavu`,
        html: studentCredentialsTemplate(credentials, loginUrl, facultyName, name, logoUrl),
        text: studentCredentialsText(credentials, loginUrl, facultyName, name),
      } as SMTPTransport.Options);
      sent++;
    } catch (err) {
      // One bad address must not cost the rest of the roster their credentials.
      console.error(`[Mail Service] Student credentials send failed for ${recipient.to}:`, err);
      failed.push({ to: recipient.to, error: smtpErrorMessage(err) });
    }
  }

  console.log(`[Mail Service] Student credentials batch: ${sent} sent, ${failed.length} failed`);

  return c.json({
    success: true,
    sent,
    failed,
    message: `Student credentials sent to ${sent} of ${recipients.length} recipients`,
  });
});
