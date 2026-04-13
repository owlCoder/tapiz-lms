import "reflect-metadata";
import "dotenv/config";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { AppDataSource } from "./config/database";
import { errorHandler } from "./Presentation/middleware/errorHandler";
import { buildContainer } from "./Infrastructure/di/container";

// Loaded once at startup — no runtime FS cost per request
const apiReferenceHtml = readFileSync(
  join(__dirname, "Presentation/static/api-reference.html"),
  "utf-8",
);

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

app.get("/api/health", (c) => c.json({ status: "ok", ts: new Date().toISOString() }));

app.onError(errorHandler);

export { app, AppDataSource };
