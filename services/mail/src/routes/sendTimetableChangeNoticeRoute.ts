import { Hono } from "hono";
import { timetableChangeNoticeTemplate, timetableChangeNoticeText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { SendTimetableChangeNoticeBody, TimetableChangeNoticeKind } from "../models/SendTimetableChangeNoticeBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

function isKind(value: unknown): value is TimetableChangeNoticeKind {
  return value === "approved" || value === "rejected";
}

const SUBJECT_BY_KIND: Record<TimetableChangeNoticeKind, string> = {
  approved: "Zahtev za izmenu rasporeda je odobren",
  rejected: "Zahtev za izmenu rasporeda je odbijen",
};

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

  const name = body.appName ?? "Tapiz Labs";
  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `${name} — ${SUBJECT_BY_KIND[kind]}`,
    html: timetableChangeNoticeTemplate(kind, subjectName, changeType, body.decisionNote, name),
    text: timetableChangeNoticeText(kind, subjectName, changeType, body.decisionNote),
    successMessage: "Timetable change notice sent successfully",
    logLabel: "Timetable change notice email sent",
  });
});
