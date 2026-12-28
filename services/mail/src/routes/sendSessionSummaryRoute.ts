import { Hono } from "hono";
import { sessionSummaryTemplate, sessionSummaryText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendSessionSummaryBody } from "../models/SendSessionSummaryBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

export const sendSessionSummaryRouter = new Hono();

sendSessionSummaryRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendSessionSummaryBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, subjectName, sessionNumber, sessionType, presentCount, absentCount, totalEnrolled, appName } = body;

  if (!to || !subjectName || sessionNumber == null || !sessionType || presentCount == null || absentCount == null || totalEnrolled == null) {
    return c.json({ error: "Missing required fields", details: "to, subjectName, sessionNumber, sessionType, presentCount, absentCount, totalEnrolled are required" }, 400);
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.sessionSummary.subject(name, sessionNumber, subjectName),
    html: sessionSummaryTemplate(subjectName, sessionNumber, sessionType, presentCount, absentCount, totalEnrolled, name, locale),
    text: sessionSummaryText(subjectName, sessionNumber, sessionType, presentCount, absentCount, totalEnrolled, locale),
    successMessage: "Session summary sent successfully",
    logLabel: "Session summary sent",
  });
});
