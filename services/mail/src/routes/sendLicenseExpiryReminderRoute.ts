import { Hono } from "hono";
import { licenseExpiryReminderTemplate } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { SendLicenseExpiryReminderBody } from "../models/SendLicenseExpiryReminderBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

const LICENSE_KEY_REGEX = /^TPZ-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/;
const PLAN_LABELS: Record<SendLicenseExpiryReminderBody["plan"], string> = {
  starter: "Starter",
  pro: "Pro",
  institution: "Institution",
};

function isPlan(value: unknown): value is SendLicenseExpiryReminderBody["plan"] {
  return value === "starter" || value === "pro" || value === "institution";
}

function formatDate(value?: string | null): string {
  if (!value) return "bez definisanog isteka";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "bez definisanog isteka";
  return new Intl.DateTimeFormat("sr-RS", { dateStyle: "long" }).format(date);
}

export const sendLicenseExpiryReminderRouter = new Hono();

sendLicenseExpiryReminderRouter.post("/", async (c) => {
  const parsed = await parseJsonBody<SendLicenseExpiryReminderBody>(c);
  if (!parsed.ok) return parsed.response;
  const body = parsed.body;

  const { to, key, plan, expiresAt, daysUntilExpiry, appName } = body;

  if (!to || !key || !plan || daysUntilExpiry == null) {
    return c.json(
      { error: "Missing required fields", details: "to, key, plan and daysUntilExpiry are required" },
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

  const name = appName ?? "Tapiz Labs";
  const planLabel = PLAN_LABELS[plan];
  const expiresLabel = formatDate(expiresAt);
  return sendMailResponse(c, {
    appName: name,
    to,
    subject: `${name} — Vaša licenca uskoro ističe`,
    html: licenseExpiryReminderTemplate(key, plan, expiresAt ?? null, daysUntilExpiry, name),
    text: [
      "Poštovani korisniče,",
      "",
      `Vaša licenca za ${name} ističe za ${daysUntilExpiry} ${daysUntilExpiry === 1 ? "dan" : "dana"}.`,
      `Plan: ${planLabel}`,
      `Istek: ${expiresLabel}`,
      "",
      key,
      "",
      "Kontaktirajte administratora institucije na vreme kako biste izbegli prekid pristupa.",
      "Ako niste očekivali ovu poruku, možete je bezbedno zanemariti.",
    ].join("\n"),
    successMessage: "License expiry reminder sent successfully",
    logLabel: "License expiry reminder email sent",
  });
});
