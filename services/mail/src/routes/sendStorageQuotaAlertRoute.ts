import { Hono } from "hono";
import { storageQuotaAlertTemplate } from "../core/emailTemplates";
import { EMAIL_REGEX } from "../core/constants";
import { SendStorageQuotaAlertBody } from "../models/SendStorageQuotaAlertBody";
import { parseJsonBody } from "../utils/requestBody";
import { sendMailResponse } from "../utils/sendMailResponse";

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

  const name = appName ?? "Tapiz Labs";
  const pct = Math.round(usedPct);
  return sendMailResponse(c, {
    appName: name,
    to,
    subject: state === "exceeded"
      ? `${name} — Kvota skladišta je prekoračena`
      : `${name} — Kvota skladišta se približava limitu`,
    html: storageQuotaAlertTemplate(scopeLabel, usedPct, state, name),
    text: [
      "Poštovani korisniče,",
      "",
      `Iskorišćenost skladišta za ${scopeLabel} je dostigla ${pct}% dozvoljene kvote.`,
      state === "exceeded"
        ? "Novi upload fajlova može biti odbijen dok se ne oslobodi prostor ili poveća kvota."
        : "Razmotrite brisanje nepotrebnih fajlova ili kontaktirajte administratora sistema radi povećanja kvote.",
    ].join("\n"),
    successMessage: "Storage quota alert sent successfully",
    logLabel: "Storage quota alert email sent",
  });
});
