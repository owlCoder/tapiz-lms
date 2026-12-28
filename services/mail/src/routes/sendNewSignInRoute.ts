import { Hono } from "hono";
import { newSignInTemplate, newSignInText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendNewSignInBody } from "../models/SendNewSignInBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

export const sendNewSignInRouter = new Hono();

sendNewSignInRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendNewSignInBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, roleLabel, signedInAt, device, location, method, appName } = body;

  if (!to || !roleLabel || !signedInAt) {
    return c.json(
      { error: "Missing required fields", details: "to, roleLabel and signedInAt are required" },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  const name = appName ?? BRAND.product;
  const details = { roleLabel, signedInAt, device, location, method };
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.newSignIn.subject(name),
    html: newSignInTemplate(details, name, locale),
    text: newSignInText(details, locale),
    successMessage: "New sign-in notice sent successfully",
    logLabel: "New sign-in notice email sent",
  });
});
