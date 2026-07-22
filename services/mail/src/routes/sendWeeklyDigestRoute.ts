import { Hono } from "hono";
import { weeklyDigestTemplate } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { SendWeeklyDigestBody } from "../models/SendWeeklyDigestBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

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

  const name = appName ?? "Tapiz Labs";
  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `${name} — Nedeljni izveštaj prisustva`,
    html: weeklyDigestTemplate(subjects, name),
    text: [
      "Nedeljni izveštaj prisustva",
      "",
      ...subjects.map((s) => `${s.subjectName}: ${s.avgAttendancePct}% (${s.totalSessions} termin(a), ${s.studentsAtRiskCount} pod rizikom)`),
    ].join("\n"),
    successMessage: "Weekly digest sent successfully",
    logLabel: "Weekly digest sent",
  });
});
