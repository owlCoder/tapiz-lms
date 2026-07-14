// src/routes/sendAlertRoute.ts
import { Hono } from "hono";
import { alertTemplate } from "../core/emailTemplates";
import { EMAIL_REGEX, URL_REGEX } from "../core/constants";
import { SendAlertBody } from "../models/SendAlertBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

export const sendAlertRouter = new Hono();

sendAlertRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendAlertBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, trigger, projectName, issueTitle, issueUrl, timesSeen } = body;

  if (!to || !trigger || !projectName || !issueTitle || !issueUrl) {
    return c.json(
      {
        error: "Missing required fields",
        details: "to, trigger, projectName, issueTitle and issueUrl are required",
      },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  if (!URL_REGEX.test(issueUrl)) {
    return c.json({ error: "Invalid issue URL" }, 400);
  }

  const name = body.appName ?? "Tapiz Sentinel";
  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `[${name}] ${trigger} · ${projectName}`,
    html: alertTemplate({ appName: name, trigger, projectName, issueTitle, issueUrl, timesSeen }),
    text: [
      `${name} — ${trigger}`,
      "",
      `Projekat: ${projectName}`,
      `${issueTitle}`,
      timesSeen ? `Viđeno ${timesSeen}×` : "",
      "",
      `Otvori: ${issueUrl}`,
    ]
      .filter(Boolean)
      .join("\n"),
    successMessage: "Alert email sent successfully",
    logLabel: "Alert email sent",
  });
});
