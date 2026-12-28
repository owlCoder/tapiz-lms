import { Hono } from "hono";
import { weeklyDigestTemplate, weeklyDigestText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendWeeklyDigestBody } from "../models/SendWeeklyDigestBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

export const sendWeeklyDigestRouter = new Hono();

sendWeeklyDigestRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendWeeklyDigestBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, subjects, appName } = body;

  if (!to || !Array.isArray(subjects) || subjects.length === 0) {
    return c.json({ error: "Missing required fields", details: "to and a non-empty subjects array are required" }, 400);
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.weeklyDigest.subject(name),
    html: weeklyDigestTemplate(subjects, name, locale),
    text: weeklyDigestText(subjects, locale),
    successMessage: "Weekly digest sent successfully",
    logLabel: "Weekly digest sent",
  });
});
