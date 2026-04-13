import "reflect-metadata";
import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { AppDataSource } from "./config/database";
import { errorHandler } from "./Presentation/middleware/errorHandler";
import { buildContainer } from "./Infrastructure/di/container";

const app = new Hono();

app.use("*", cors({ origin: process.env.CLIENT_URL ?? "*" }));

const routers = buildContainer(AppDataSource);

app.route("/api/auth",          routers.auth);
app.route("/api/sessions",      routers.session);
app.route("/api/attendance",    routers.attendance);
app.route("/api/students",      routers.student);
app.route("/api/subjects",      routers.subject);
app.route("/api/notifications", routers.notification);
app.route("/api/reports",       routers.report);
app.route("/api/assistants",    routers.assistant);
app.route("/api/score-sheets",  routers.scoreSheet);
app.route("/api/forms",         routers.form);

app.get("/api/health", async (c) => {
  const start = Date.now();
  let dbStatus = "disconnected";
  let dbLatencyMs: number | null = null;

  try {
    if (AppDataSource.isInitialized) {
      const queryStart = Date.now();
      await AppDataSource.query("SELECT 1");
      dbLatencyMs = Date.now() - queryStart;
      dbStatus = "connected";
    } else {
      dbStatus = "not_initialized";
    }
  } catch (err) {
    dbStatus = "error";
    console.error("[Health] DB check failed:", err);
  }

  const uptimeSeconds = process.uptime();

  return c.json({
    status: dbStatus === "connected" ? "healthy" : "unhealthy",
    timestamp: new Date().toISOString(),
    uptime: uptimeSeconds,
    database: {
      status: dbStatus,
      latency_ms: dbLatencyMs,
    },
    environment: process.env.NODE_ENV ?? "development",
    version: process.env.npm_package_version ?? "1.0.0",
  });
});
app.onError(errorHandler);

export { app, AppDataSource };
