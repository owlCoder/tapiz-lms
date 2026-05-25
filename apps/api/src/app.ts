import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { swaggerUI } from "@hono/swagger-ui";
import { db } from "@Infrastructure/db/index";
import { errorHandler } from "@Presentation/middleware/errorHandler";
import { buildContainer } from "@Infrastructure/di/container";
import { buildDocsHtml, type RouteDescriptor } from "@Presentation/docs";
import { buildOpenApiDocument } from "@Presentation/openapi/buildOpenApiDocument";

const API_VERSION = process.env.API_VERSION ?? process.env.npm_package_version ?? "1.0.0";

export function registerRoutes(app: Hono, db: Parameters<typeof buildContainer>[0]): void {
  const routers = buildContainer(db);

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
  app.route("/api/posts",         routers.post);
  app.route("/api/materials",           routers.material);
  app.route("/api/public/materials",    routers.publicMaterial);
  app.route("/api/knowledge",     routers.knowledge);
  app.route("/api/institutions",    routers.institution);
  app.route("/api/admin",           routers.admin);
  app.route("/api/faculty-manager", routers.facultyManager);
  app.route("/api/versions",      routers.versionHistory);
  app.route("/api/health",        routers.health);
  app.route("/api/maintenance",   routers.maintenance);
  app.route("/api/status",        routers.status);
  app.route("/api/todos",         routers.todos);

  const renderDocs = (): string => buildDocsHtml(app.routes as RouteDescriptor[], { apiVersion: API_VERSION });
  app.get("/api/openapi.json", (c) => {
    const reqUrl = new URL(c.req.url);
    const serverUrl = `${reqUrl.protocol}//${reqUrl.host}`;
    const doc = buildOpenApiDocument(app.routes as RouteDescriptor[], API_VERSION, serverUrl);
    return c.json(doc);
  });
  app.get("/api/swagger", swaggerUI({ url: "/api/openapi.json" }));
  app.get("/",          (c) => c.html(renderDocs()));
  app.get("/api/docs",  (c) => c.html(renderDocs()));

  app.onError(errorHandler);
}

const app = new Hono();

app.use("*", secureHeaders());

const allowedOrigins = process.env.CLIENT_URL?.split(',').map(url => url.trim()) ?? [];
app.use("*", cors({
  origin: (origin) => allowedOrigins.length === 0 ? '*' : (allowedOrigins.includes(origin) ? origin : null),
  credentials: true,
}));

registerRoutes(app, db);

export { app };
