// src/routes/sendResetPasswordRoute.ts
import { Hono } from "hono";
import { passwordResetTemplate, passwordResetText } from "../core/emailTemplates";
import { EMAIL_REGEX, URL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendResetPasswordBody } from "../models/SendResetPasswordBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

export const sendResetPasswordRouter = new Hono();

sendResetPasswordRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendResetPasswordBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, link, appName, logoUrl } = body;

  if (!to || !link) {
    return c.json(
      { error: "Missing required fields", details: "to and link are required" },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  if (!URL_REGEX.test(link)) {
    return c.json({ error: "Invalid reset link URL" }, 400);
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.passwordReset.subject(name),
    html: passwordResetTemplate(link, name, logoUrl, locale),
    text: passwordResetText(link, name, locale),
    successMessage: "Reset password email sent successfully",
    logLabel: "Reset password email sent",
  });
});
