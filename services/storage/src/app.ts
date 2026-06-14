import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { apiKeyAuth } from "./middleware/authMiddleware";
import { uploadRouter } from "./routes/uploadRoute";
import { deleteRouter } from "./routes/deleteRoute";
import { downloadUrlRouter } from "./routes/downloadUrlRoute";
import { docsHtml } from "./core/docs";

const app = new Hono();

const allowedOrigins =
  process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

// 250 MB body limit for upload endpoint
app.use("/api/storage/upload", bodyLimit({ maxSize: 250 * 1024 * 1024 }));

// API key auth on all storage routes
app.use("/api/storage/*", apiKeyAuth);

// ── Routes ────────────────────────────────────────────────────────────────────
app.route("/api/storage/upload",        uploadRouter);
app.route("/api/storage/files",         deleteRouter);
app.route("/api/storage/download-url",  downloadUrlRouter);
app.route("/api/storage/download",      downloadUrlRouter);

// ── Health ────────────────────────────────────────────────────────────────────
app.get("/api/storage/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// Canonical health alias — GET /api/health (public, no API key).
app.get("/api/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// ── Landing ───────────────────────────────────────────────────────────────────
// Public branded status page at the root (outside the /api/storage/* API-key gate).
app.get("/",         (c) => c.html(docsHtml));
app.get("/api/docs", (c) => c.html(docsHtml));

app.onError(errorHandler);

export { app };
