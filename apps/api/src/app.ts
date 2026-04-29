import "reflect-metadata";
import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { AppDataSource } from "./Infrastructure/config/database";
import { errorHandler } from "./Presentation/middleware/errorHandler";
import { buildContainer } from "./Infrastructure/di/container";
import { docsHtml } from "./core/docs";
import { serveStatic } from "@hono/node-server/serve-static";

const app = new Hono();

const allowedOrigins = process.env.CLIENT_URL?.split(',').map(url => url.trim()) ?? ['*'];
app.use("*", cors({ origin: allowedOrigins }));
app.use('/favicon.ico', serveStatic({ path: './public/favicon.ico' }))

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
app.route("/api/versions",      routers.versionHistory);
app.route("/api/health",        routers.health);
app.route("/api/maintenance",   routers.maintenance);

app.get("/",          (c) => c.html(docsHtml));
app.get("/api/docs",  (c) => c.html(docsHtml));

app.onError(errorHandler);

export { app, AppDataSource };
