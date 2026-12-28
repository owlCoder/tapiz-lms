import { Hono } from "hono";
import { resourceBookingNoticeTemplate, resourceBookingNoticeText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { localeAndMessages } from "../core/i18n";
import { SendResourceBookingNoticeBody, ResourceBookingNoticeKind } from "../models/SendResourceBookingNoticeBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";
import { BRAND } from "../core/brand";

function isKind(value: unknown): value is ResourceBookingNoticeKind {
  return value === "rejected" || value === "cancelled" || value === "approved";
}

export const sendResourceBookingNoticeRouter = new Hono();

sendResourceBookingNoticeRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendResourceBookingNoticeBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, kind, resourceName, startTime, endTime, appName } = body;

  if (!to || !kind || !resourceName || !startTime || !endTime) {
    return c.json(
      { error: "Missing required fields", details: "to, kind, resourceName, startTime and endTime are required" },
      400,
    );
  }

  if (!EMAIL_REGEX.test(to)) {
    return c.json({ error: "Invalid email format" }, 400);
  }

  if (!isKind(kind)) {
    return c.json({ error: "Invalid kind" }, 400);
  }

  const name = appName ?? BRAND.product;
  const { locale, t } = localeAndMessages(body.locale);

  return sendMailResponse(c, {
    appName: name,
    to,
    subject: t.resourceBooking.subject(name, t.resourceBooking[kind].subject),
    html: resourceBookingNoticeTemplate(kind, resourceName, startTime, endTime, name, locale),
    text: resourceBookingNoticeText(kind, resourceName, startTime, endTime, locale),
    successMessage: "Resource booking notice sent successfully",
    logLabel: "Resource booking notice email sent",
  });
});
