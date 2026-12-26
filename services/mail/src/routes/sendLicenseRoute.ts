import { Hono } from "hono";
import { licenseKeyTemplate, licenseKeyText, licensePlanLabel } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendLicenseBody } from "../models/SendLicenseBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

const LICENSE_KEY_REGEX = /^TPZ-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
function isPlan(value: unknown): value is SendLicenseBody["plan"] {
  return value === "starter" || value === "pro" || value === "institution";
}

export const sendLicenseRouter = new Hono();

sendLicenseRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendLicenseBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, key, plan, expiresAt, isTrial, appName } = body;

  if (!to || !key || !plan) {
    return c.json(
      { error: "Missing required fields", details: "to, key and plan are required" },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  if (!LICENSE_KEY_REGEX.test(key)) {
    return c.json({ error: "Invalid license key format" }, 400);
  }

  if (!isPlan(plan)) {
    return c.json({ error: "Invalid plan" }, 400);
  }

  if (expiresAt) {
    const date = new Date(expiresAt);
    if (Number.isNaN(date.getTime())) {
      return c.json({ error: "Invalid expiresAt date" }, 400);
    }
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.license.subject(name, licensePlanLabel(plan)),
    html: licenseKeyTemplate(key, plan, expiresAt ?? null, isTrial ?? false, name, locale),
    text: licenseKeyText(key, plan, expiresAt ?? null, isTrial ?? false, name, locale),
    successMessage: "License key sent successfully",
    logLabel: "License email sent",
  });
});
