import "dotenv/config";
import { Hono }        from "hono";
import { cors }        from "hono/cors";
import { bodyLimit }   from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { scoresheetRouter } from "./routes/scoresheetRoute";
import { formsRouter }      from "./routes/formsRoute";
import { examRegistrationsRouter } from "./routes/examRegistrationsRoute";
import { docsHtml }         from "./core/docs";

const app = new Hono();

// ── CORS ───────────────────────────────────────────────────────────────────
const allowedOrigins =
  process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

// ── Body limit (50 MB) ─────────────────────────────────────────────────────
app.use("/api/excel/*", bodyLimit({ maxSize: 50 * 1024 * 1024 }));

// ── Excel routes ───────────────────────────────────────────────────────────
app.route("/api/excel/score-sheet", scoresheetRouter);
app.route("/api/excel/forms",       formsRouter);
app.route("/api/excel/exam-registrations", examRegistrationsRouter);

// ── Health check ───────────────────────────────────────────────────────────
app.get("/api/excel/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// Canonical health alias — GET /api/health (public).
app.get("/api/health", (c) =>
  c.json({ status: "ok", ts: new Date().toISOString() }),
);

// ── API docs (root + /api/docs) ────────────────────────────────────────────
app.get("/",         (c) => c.html(docsHtml));
app.get("/api/docs", (c) => c.html(docsHtml));

// ── Global error handler ───────────────────────────────────────────────────
app.onError(errorHandler);

export { app };
