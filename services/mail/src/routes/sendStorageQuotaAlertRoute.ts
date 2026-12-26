import { Hono } from "hono";
import { storageQuotaAlertTemplate, storageQuotaAlertText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendStorageQuotaAlertBody } from "../models/SendStorageQuotaAlertBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

function isState(value: unknown): value is SendStorageQuotaAlertBody["state"] {
  return value === "warning" || value === "exceeded";
}

export const sendStorageQuotaAlertRouter = new Hono();

sendStorageQuotaAlertRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendStorageQuotaAlertBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, scopeLabel, usedPct, state, appName } = body;

  if (!to || !scopeLabel || usedPct == null || !state) {
    return c.json(
      { error: "Missing required fields", details: "to, scopeLabel, usedPct and state are required" },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  if (!isState(state)) {
    return c.json({ error: "Invalid state" }, 400);
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: state === "exceeded"
      ? t.storageQuota.subjectExceeded(name)
      : t.storageQuota.subjectWarning(name),
    html: storageQuotaAlertTemplate(scopeLabel, usedPct, state, name, locale),
    text: storageQuotaAlertText(scopeLabel, usedPct, state, locale),
    successMessage: "Storage quota alert sent successfully",
    logLabel: "Storage quota alert email sent",
  });
});
