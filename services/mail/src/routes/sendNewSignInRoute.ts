import { Hono } from "hono";
import { newSignInTemplate, newSignInText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { SendNewSignInBody } from "../models/SendNewSignInBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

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

  const name = appName ?? "Tapiz Labs";
  const details = { roleLabel, signedInAt, device, location, method };

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `${name} — Nova prijava na Vaš nalog`,
    html: newSignInTemplate(details, name),
    text: newSignInText(details),
    successMessage: "New sign-in notice sent successfully",
    logLabel: "New sign-in notice email sent",
  });
});
