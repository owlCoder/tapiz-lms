import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { apiKeyAuth } from "./middleware/authMiddleware";
import { adminAuthMiddleware } from "./middleware/adminAuth";
import { cronSecretAuth } from "./middleware/internalAuth";
import { docsHtml } from "./core/docs";

// v2 data plane
import { uploadsRouter } from "./routes/v2/uploadsRoute";
import { filesRouter } from "./routes/v2/filesRoute";
import { quotaRouter, usageRouter } from "./routes/v2/quotaUsageRoute";

// admin plane
import { adminRouter } from "./routes/admin/adminRoute";

// internal plane
import { internalRouter } from "./routes/internal/internalRoute";
import { sourcemapsRouter } from "./routes/internal/sourcemapsRoute";

// public
import { publicRouter } from "./routes/publicRoute";

// ops
import { healthRouter, metricsRouter } from "./routes/opsRoute";

const app = new Hono();

const allowedOrigins =
  process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

// Body limits — v2 direct-upload fallback is meant for small/service-to-service
// files; the presigned flow never sends bytes through this process at all.
app.use("/api/v2/files", bodyLimit({ maxSize: 25 * 1024 * 1024 }));
app.use("/api/v2/files/*/versions", bodyLimit({ maxSize: 25 * 1024 * 1024 }));

// ── Auth ─────────────────────────────────────────────────────────────────────
// Data plane: shared secret for now — spec section 8 calls for
// "x-api-secret (kratkoročno) → potpisani service JWT (dugoročno)"; short-term
// means reusing the existing STORAGE_SERVICE_SECRET mechanism rather than
// standing up a separate service-JWT issuer in this task. Service JWT upgrade
// is future work (see final report open questions).
app.use("/api/v2/*", apiKeyAuth);
app.use("/api/admin/*", adminAuthMiddleware); // admin plane — LMS OAuth JWT, super_admin
app.use("/internal/jobs/tick", cronSecretAuth); // internal plane — cron secret
// NOTE: /internal/scan-result verifies its own HMAC signature inside the route
// handler (needs the raw body before Hono's json() parsing), not as middleware.

// ── v2 data plane ────────────────────────────────────────────────────────────
app.route("/api/v2/uploads", uploadsRouter);
app.route("/api/v2/files", filesRouter);
app.route("/api/v2/quota", quotaRouter);
app.route("/api/v2/usage", usageRouter);

// ── Admin plane ──────────────────────────────────────────────────────────────
app.route("/api/admin", adminRouter);

// ── Internal plane ───────────────────────────────────────────────────────────
app.route("/internal", internalRouter);
// Body limit for sourcemaps: individual .map files can be a few MB (embed sourcesContent).
app.use("/internal/sourcemaps/*", bodyLimit({ maxSize: 20 * 1024 * 1024 }));
app.route("/internal/sourcemaps", sourcemapsRouter);

// ── Public ───────────────────────────────────────────────────────────────────
app.route("/public", publicRouter);

// ── Ops ──────────────────────────────────────────────────────────────────────
app.route("/api", healthRouter); // GET /api/health, /api/ready
app.route("/", metricsRouter); // GET /metrics

// ── Landing ──────────────────────────────────────────────────────────────────
app.get("/", (c) => c.html(docsHtml));
app.get("/api/docs", (c) => c.html(docsHtml));

app.onError(errorHandler);

export { app };
