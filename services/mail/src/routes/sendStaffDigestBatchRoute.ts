import { Hono } from "hono";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { staffDigestTemplate, staffDigestText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { messagesFor, resolveEmailLocale } from "../core/i18n";
import { getSmtpFrom, getTransporter } from "../core/mailer";
import type { DigestCadence, SendStaffDigestBatchBody } from "../models/SendDigestBatchBody";
import { parseJsonBody } from "../utils/requestBody";
import { createSendThrottle } from "../utils/sendThrottle";
import { smtpErrorMessage } from "../utils/smtpErrorUtil";
import { BRAND } from "../core/brand";

export const sendStaffDigestBatchRouter = new Hono();

/**
 * Upper bound on one batch — same limit and same reason as the student-credentials batch: the whole
 * batch is sent inside a single request, so the caller chunks to this size to keep any one
 * invocation from sitting on SMTP indefinitely.
 */
const MAX_RECIPIENTS = 100;

const CADENCES: readonly DigestCadence[] = ["daily", "weekly"];

sendStaffDigestBatchRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendStaffDigestBatchBody>(c);
  if (!parsed.ok) return parsed.response;
  const { cadence, recipients, appName, preferencesUrl } = parsed.body;
  // Batch-level default; each recipient may override it with their own language below.
  const batchLocale = resolveEmailLocale(parsed.body.locale);

  if (!CADENCES.includes(cadence)) {
    return c.json({ error: "Invalid cadence", details: "cadence must be 'daily' or 'weekly'" }, 400);
  }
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
  for (const recipient of recipients) {
    if (!recipient?.to || !EMAIL_REGEX.test(recipient.to)) {
      return c.json({ error: "Invalid email format", details: recipient?.to ?? "" }, 400);
    }
    // An empty subject list means the caller had nothing to report for this person. That send should
    // never have been queued — suppression is the caller's job — so reject the batch rather than
    // mailing a blank digest.
    if (!Array.isArray(recipient.subjects) || recipient.subjects.length === 0) {
      return c.json(
        { error: "Empty digest", details: `no subjects for ${recipient.to}` },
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
   * Sequential, not Promise.all: one SMTP connection carries the batch, and firing a hundred
   * concurrent sends at it is how the server starts refusing them.
   */
  const throttle = createSendThrottle();

  for (const recipient of recipients) {
    // Paced so a digest run does not arrive as one burst; no-op before the first send.
    await throttle();

    // Resolved per recipient: one cron run fans out to a whole faculty, which routinely mixes
    // languages. Falls back to the batch locale, then to `sr`.
    const locale = resolveEmailLocale(recipient.locale ?? batchLocale);
    const t = messagesFor(locale);

    try {
      await transporter.sendMail({
        from,
        to: recipient.to,
        subject: cadence === "daily" ? t.staffDigest.subjectDaily(name) : t.staffDigest.subjectWeekly(name),
        html: staffDigestTemplate(cadence, recipient.subjects, name, preferencesUrl, locale),
        text: staffDigestText(cadence, recipient.subjects, locale),
      } as SMTPTransport.Options);
      sent++;
    } catch (err) {
      // One bad address must not cost everyone else their digest.
      console.error(`[Mail Service] Staff digest send failed for ${recipient.to}:`, err);
      failed.push({ to: recipient.to, error: smtpErrorMessage(err) });
    }
  }

  console.log(`[Mail Service] Staff digest batch (${cadence}): ${sent} sent, ${failed.length} failed`);

  return c.json({
    success: true,
    sent,
    failed,
    message: `Digest sent to ${sent} of ${recipients.length} recipients`,
  });
});
