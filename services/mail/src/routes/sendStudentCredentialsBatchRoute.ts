// src/routes/sendStudentCredentialsBatchRoute.ts
import { Hono } from "hono";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { studentCredentialsTemplate, studentCredentialsText } from "../core/emailTemplates";
import { EMAIL_REGEX, URL_REGEX } from "../core/constants";
import { messagesFor, resolveEmailLocale } from "../core/i18n";
import { getSmtpFrom, getTransporter } from "../core/mailer";
import type { SendStudentCredentialsBatchBody } from "../models/SendStudentCredentialsBatchBody";
import { parseJsonBody } from "../utils/requestBody";
import { createSendThrottle } from "../utils/sendThrottle";
import { smtpErrorMessage } from "../utils/smtpErrorUtil";
import { BRAND } from "../core/brand";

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
  // Batch-level default; each student may override it with their own language below.
  const batchLocale = resolveEmailLocale(parsed.body.locale);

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
    if (!recipient.firstName) {
      return c.json(
        { error: "Missing required fields", details: "firstName is required" },
        400,
      );
    }
    /*
     * Two accepted keys during the rollout (see SendStudentCredentialsBatchBody for the removal
     * order). `setPasswordLink` is the new name and is always a URL, so it is validated as one.
     * `temporaryPassword` currently carries a URL too, but an older caller may still send a real
     * password under it — validating that key as a URL would reject those sends, so it is only
     * checked for presence.
     */
    if (recipient.setPasswordLink !== undefined && !URL_REGEX.test(recipient.setPasswordLink)) {
      return c.json(
        { error: "Invalid set-password link", details: recipient.to },
        400,
      );
    }
    if (!recipient.setPasswordLink && !recipient.temporaryPassword) {
      return c.json(
        {
          error: "Missing required fields",
          details: "either setPasswordLink or temporaryPassword is required",
        },
        400,
      );
    }
  }

  const name = appName ?? BRAND.product;
  const transporter = getTransporter();
  const from = `"${name}" <${getSmtpFrom()}>`;

  const failed: { to: string; error: string }[] = [];
  let sent = 0;

  /*
   * Sequential, not Promise.all: these go through one SMTP connection, and firing a hundred
   * concurrent sends at it is how the server starts refusing them. A slow batch is fine — the
   * caller already treats this as a background step.
   */
  const throttle = createSendThrottle();

  for (const recipient of recipients) {
    // Paced so a full roster import does not arrive as one burst; no-op before the first send.
    await throttle();

    const credentials = {
      firstName: recipient.firstName,
      email: recipient.to,
      // Presence of one of the two was enforced above, so this is always a string here.
      setPasswordLink: (recipient.setPasswordLink ?? recipient.temporaryPassword) as string,
    };
    // Resolved per student: one roster import covers a whole cohort, which routinely mixes
    // languages. Falls back to the batch locale, then to `sr`.
    const locale = resolveEmailLocale(recipient.locale ?? batchLocale);
    const t = messagesFor(locale);

    try {
      await transporter.sendMail({
        from,
        to: recipient.to,
        subject: t.studentCredentials.subject(name),
        html: studentCredentialsTemplate(credentials, loginUrl, facultyName, name, logoUrl, locale),
        text: studentCredentialsText(credentials, loginUrl, facultyName, name, locale),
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
