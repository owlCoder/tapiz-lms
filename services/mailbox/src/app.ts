import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { mailboxRateLimiter } from "./middleware/rateLimiter";
import { apiKeyAuth } from "./middleware/authMiddleware";
import { presetsRouter } from "./routes/presetsRoute";
import { accountsRouter } from "./routes/accountsRoute";
import { foldersRouter } from "./routes/foldersRoute";
import { messagesRouter } from "./routes/messagesRoute";
import { sendRouter } from "./routes/sendRoute";
import { docsHtml } from "./core/docs";

const app = new Hono();

// ── CORS ──────────────────────────────────────────────────────────
const allowedOrigins =
  process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

// ── Body limit ───────────────────────────────────────────────────
// Send accepts base64-encoded attachments, so it gets a larger cap (25 MB)
// than the rest of the API (1 MB — account CRUD/sync/flags payloads are
// tiny). The more specific route registers its middleware first so it wins
// over the general "/api/mailbox/*" limiter below.
app.use("/api/mailbox/send", bodyLimit({ maxSize: 25 * 1024 * 1024 }));
app.use("/api/mailbox/*", bodyLimit({ maxSize: 1 * 1024 * 1024 }));

// Auth middleware — server-to-server only, LMS API is the only caller.
app.use("/api/mailbox/*", apiKeyAuth);

// ── Rate limiter (60 req / 15 min per IP; test-connection has its own stricter one) ──
app.use("/api/mailbox/*", mailboxRateLimiter);

// ── Mailbox routes ────────────────────────────────────────────────
app.route("/api/mailbox/presets", presetsRouter);
app.route("/api/mailbox/accounts", accountsRouter);
app.route("/api/mailbox/folders", foldersRouter);
app.route("/api/mailbox/messages", messagesRouter);
app.route("/api/mailbox/send", sendRouter);

// ── Health check ──────────────────────────────────────────────────
app.get("/api/mailbox/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// Canonical health alias — GET /api/health (public, no API key).
app.get("/api/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// ── API docs (root + /api/docs) ───────────────────────────────────
app.get("/", (c) => c.html(docsHtml));
app.get("/api/docs", (c) => c.html(docsHtml));

// ── Global error handler ──────────────────────────────────────────
app.onError(errorHandler);

export { app };
