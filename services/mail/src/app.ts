import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { mailRateLimiter } from "./middleware/rateLimiter";
import { send2faRouter } from "./routes/send2faRoute";
import { sendResetPasswordRouter } from "./routes/sendResetPasswordRoute";
import { sendSessionSummaryRouter } from "./routes/sendSessionSummaryRoute";
import { sendWeeklyDigestRouter } from "./routes/sendWeeklyDigestRoute";
import { sendLicenseRouter } from "./routes/sendLicenseRoute";
import { sendLicenseExpiryReminderRouter } from "./routes/sendLicenseExpiryReminderRoute";
import { sendStorageQuotaAlertRouter } from "./routes/sendStorageQuotaAlertRoute";
import { sendInvoiceRouter } from "./routes/sendInvoiceRoute";
import { sendAlertRouter } from "./routes/sendAlertRoute";
import { sendResourceBookingNoticeRouter } from "./routes/sendResourceBookingNoticeRoute";
import { sendTimetableChangeNoticeRouter } from "./routes/sendTimetableChangeNoticeRoute";
import { sendStudentCredentialsBatchRouter } from "./routes/sendStudentCredentialsBatchRoute";
import { sendStaffDigestBatchRouter } from "./routes/sendStaffDigestBatchRoute";
import { sendStudentDigestBatchRouter } from "./routes/sendStudentDigestBatchRoute";
import { sendInvoiceReminderRouter } from "./routes/sendInvoiceReminderRoute";
import { sendNewSignInRouter } from "./routes/sendNewSignInRoute";
import { docsHtml } from "./core/docs";
import { apiKeyAuth } from "./middleware/authMiddleware";
import { createReadyRouter } from "./routes/readyRoute";

const app = new Hono();

// Public readiness for the LMS status aggregator. It deliberately sits outside
// the authenticated /api/mail/* send surface and never sends a test message.
app.route("/api/ready", createReadyRouter());

// ── CORS ──────────────────────────────────────────────────────────
const allowedOrigins =
  process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

// ── Body limit (5 MB — većina poruka je sitna; faktura nosi PDF prilog u base64) ──
app.use("/api/mail/*", bodyLimit({ maxSize: 5 * 1024 * 1024 }));

// Auth middleware
app.use("/api/mail/*", apiKeyAuth); 

// ── Rate limiter (10 req / 15 min per IP) ─────────────────────────
app.use("/api/mail/*", mailRateLimiter);

// ── Mail routes ───────────────────────────────────────────────────
app.route("/api/mail/send-2fa", send2faRouter);
app.route("/api/mail/send-reset-password", sendResetPasswordRouter);
app.route("/api/mail/send-session-summary", sendSessionSummaryRouter);
// Kept for the single-recipient weekly send; superseded by the batched digest routes below (#71).
app.route("/api/mail/send-weekly-digest", sendWeeklyDigestRouter);
// Batched digest sends: ONE request per <=100 recipients, because this service rate-limits per IP
// and every LMS call shares one egress IP — a per-recipient loop would starve 2FA/reset mail.
app.route("/api/mail/send-staff-digest-batch", sendStaffDigestBatchRouter);
app.route("/api/mail/send-student-digest-batch", sendStudentDigestBatchRouter);
app.route("/api/mail/send-license", sendLicenseRouter);
app.route("/api/mail/send-license-expiry-reminder", sendLicenseExpiryReminderRouter);
app.route("/api/mail/send-storage-quota-alert", sendStorageQuotaAlertRouter);
app.route("/api/mail/send-invoice", sendInvoiceRouter);
app.route("/api/mail/send-alert", sendAlertRouter);
app.route("/api/mail/send-resource-booking-notice", sendResourceBookingNoticeRouter);
app.route("/api/mail/send-timetable-change-notice", sendTimetableChangeNoticeRouter);
app.route("/api/mail/send-student-credentials-batch", sendStudentCredentialsBatchRouter);
app.route("/api/mail/send-invoice-reminder", sendInvoiceReminderRouter);
app.route("/api/mail/send-new-sign-in", sendNewSignInRouter);

// ── Health check ──────────────────────────────────────────────────
app.get("/api/mail/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// Canonical health alias — GET /api/health (public, no API key).
app.get("/api/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// ── API docs (root + /api/docs) ───────────────────────────────────
app.get("/",         (c) => c.html(docsHtml));
app.get("/api/docs", (c) => c.html(docsHtml));

// ── Global error handler ──────────────────────────────────────────
app.onError(errorHandler);

export { app };
