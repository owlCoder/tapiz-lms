import { Hono } from "hono";
import { timetableChangeNoticeTemplate, timetableChangeNoticeText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendTimetableChangeNoticeBody, TimetableChangeNoticeKind } from "../models/SendTimetableChangeNoticeBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

function isKind(value: unknown): value is TimetableChangeNoticeKind {
  return value === "approved" || value === "rejected";
}

export const sendTimetableChangeNoticeRouter = new Hono();

sendTimetableChangeNoticeRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendTimetableChangeNoticeBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, kind, subjectName, changeType } = body;

  if (!to || !kind || !subjectName || !changeType) {
    return c.json(
      { error: "Missing required fields", details: "to, kind, subjectName and changeType are required" },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  if (!isKind(kind)) {
    return c.json({ error: "Invalid kind" }, 400);
  }

  const name = body.appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.timetableChange.subject(name, t.timetableChange[kind].subject),
    html: timetableChangeNoticeTemplate(kind, subjectName, changeType, body.decisionNote, name, locale),
    text: timetableChangeNoticeText(kind, subjectName, changeType, body.decisionNote, locale),
    successMessage: "Timetable change notice sent successfully",
    logLabel: "Timetable change notice email sent",
  });
});
