import { Hono } from "hono";
import { resourceBookingNoticeTemplate, resourceBookingNoticeText } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { SendResourceBookingNoticeBody, ResourceBookingNoticeKind } from "../models/SendResourceBookingNoticeBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

function isKind(value: unknown): value is ResourceBookingNoticeKind {
  return value === "rejected" || value === "cancelled" || value === "approved";
}

const SUBJECT_BY_KIND: Record<ResourceBookingNoticeKind, string> = {
  rejected: "Zahtev za rezervaciju je odbijen",
  cancelled: "Rezervacija resursa je otkazana",
  approved: "Zahtev za rezervaciju je odobren",
};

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

  const name = appName ?? "Tapiz Labs";
  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `${name} — ${SUBJECT_BY_KIND[kind]}`,
    html: resourceBookingNoticeTemplate(kind, resourceName, startTime, endTime, name),
    text: resourceBookingNoticeText(kind, resourceName, startTime, endTime),
    successMessage: "Resource booking notice sent successfully",
    logLabel: "Resource booking notice email sent",
  });
});
