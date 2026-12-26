import { Hono } from "hono";
import type SMTPTransport from "nodemailer/lib/smtp-transport";
import { studentDigestTemplate, studentDigestText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { messagesFor, resolveEmailLocale } from "../core/i18n";
import { getSmtpFrom, getTransporter } from "../core/mailer";
import type { DigestCadence, SendStudentDigestBatchBody } from "../models/SendDigestBatchBody";
import { parseJsonBody } from "../utils/requestBody";
import { createSendThrottle } from "../utils/sendThrottle";
import { smtpErrorMessage } from "../utils/smtpErrorUtil";
import { BRAND } from "../core/brand";

export const sendStudentDigestBatchRouter = new Hono();

/** Same bound and rationale as the other batch routes — one request carries the whole chunk. */
const MAX_RECIPIENTS = 100;

const CADENCES: readonly DigestCadence[] = ["daily", "weekly"];

sendStudentDigestBatchRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendStudentDigestBatchBody>(c);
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
    if (!recipient.firstName) {
      return c.json({ error: "Missing required fields", details: "firstName is required" }, 400);
    }
    const deadlines = Array.isArray(recipient.deadlines) ? recipient.deadlines : [];
    const grades = Array.isArray(recipient.grades) ? recipient.grades : [];
    // Nothing due and nothing graded means there is nothing to say. A recurring "no news" email is
    // the fastest way to get the whole digest filtered, so this is rejected rather than sent — the
    // caller is expected to have dropped the recipient already.
    if (deadlines.length === 0 && grades.length === 0) {
      return c.json({ error: "Empty digest", details: `nothing to report for ${recipient.to}` }, 400);
    }
  }

  const name = appName ?? BRAND.product;
  const transporter = getTransporter();
  const from = `"${name}" <${getSmtpFrom()}>`;

  const failed: { to: string; error: string }[] = [];
  let sent = 0;

  const throttle = createSendThrottle();

  // Sequential for the same reason as the sibling batch routes: one shared SMTP connection.
  for (const recipient of recipients) {
    // Paced so a digest run does not arrive as one burst; no-op before the first send.
    await throttle();

    // Resolved per recipient: a cohort routinely mixes languages. Falls back to the batch locale,
    // then to `sr`.
    const locale = resolveEmailLocale(recipient.locale ?? batchLocale);
    const t = messagesFor(locale);

    try {
      await transporter.sendMail({
        from,
        to: recipient.to,
        subject:
          cadence === "daily" ? t.studentDigest.subjectDaily(name) : t.studentDigest.subjectWeekly(name),
        html: studentDigestTemplate(
          cadence,
          recipient.firstName,
          recipient.deadlines,
          recipient.grades,
          name,
          preferencesUrl,
          locale,
        ),
        text: studentDigestText(
          cadence,
          recipient.firstName,
          recipient.deadlines,
          recipient.grades,
          locale,
        ),
      } as SMTPTransport.Options);
      sent++;
    } catch (err) {
      console.error(`[Mail Service] Student digest send failed for ${recipient.to}:`, err);
      failed.push({ to: recipient.to, error: smtpErrorMessage(err) });
    }
  }

  console.log(`[Mail Service] Student digest batch (${cadence}): ${sent} sent, ${failed.length} failed`);

  return c.json({
    success: true,
    sent,
    failed,
    message: `Digest sent to ${sent} of ${recipients.length} recipients`,
  });
});
