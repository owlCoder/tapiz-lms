import "dotenv/config";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { db } from "./Infrastructure/db/index";
import { buildContainer } from "./Infrastructure/di/container";
import { errorHandler } from "./Presentation/middleware/errorHandler";
import { correlationId } from "./Presentation/middleware/correlationId";
import { initTelemetry } from "./Infrastructure/logging/telemetry";
import { swaggerUI } from "@hono/swagger-ui";
import { RouteDescriptor } from "./Presentation/docs";
import { buildSwaggerDocsHtml } from "./Presentation/docsSwagger";
import { buildOpenApiDocument } from "./Presentation/openapi/buildOpenApiDocument";

const API_VERSION = process.env.API_VERSION ?? "0.0.0";

export function registerRoutes(app: Hono, db: Parameters<typeof buildContainer>[0]): void {
  const { routers, planDefinitionService } = buildContainer(db);

  app.use("*", (c, next) => {
    c.set("planDefinitionService", planDefinitionService);
    return next();
  });

  app.route("/auth", routers.auth);
  app.route("/sessions", routers.session);
  app.route("/attendance", routers.attendance);
  app.route("/students", routers.student);
  app.route("/subjects", routers.subject);
  app.route("/notifications", routers.notification);
  app.route("/reports", routers.report);
  app.route("/assistants", routers.assistant);
  app.route("/score-sheets", routers.scoreSheet);
  app.route("/forms", routers.form);
  app.route("/posts", routers.post);
  app.route("/materials", routers.material);
  app.route("/public/materials", routers.publicMaterial);
  app.route("/knowledge", routers.knowledge);
  app.route("/institutions", routers.institution);
  app.route("/admin/licenses", routers.adminLicenses);
  app.route("/admin/plans", routers.adminPlans);
  app.route("/admin/billing", routers.billing);
  app.route("/admin", routers.admin);
  app.route("/faculty-manager", routers.facultyManager);
  app.route("/versions", routers.versionHistory);
  // Canonical public health alias — GET /api/health returns 200 without auth.
  // Registered before the health router so it shadows the super_admin-only
  // root health route; /api/health/live, /api/health/ready stay unchanged.
  app.get("/health", (c) =>
    c.json({ status: "ok", service: "tapiz-rest-api", timestamp: new Date().toISOString() }),
  );
  app.route("/health", routers.health);
  app.route("/maintenance", routers.maintenance);
  app.route("/oauth", routers.oauth);
  app.route("/todos", routers.todos);
  app.route("/news", routers.news);
  app.route("/audit", routers.audit);
  app.route("/drafts", routers.draft);
  app.route("/office-hours", routers.officeHours);
  app.route("/activity-log", routers.activityLog);
  app.route("/documents", routers.documents);
  app.route("/document-folders", routers.documentFolders);
  app.route("/plans", routers.plans);
  app.route("/licenses", routers.licenses);

  app.get("/openapi.json", (c) => {
    const reqUrl = new URL(c.req.url);

    const serverUrl = `${reqUrl.protocol}//${reqUrl.host}`;

    const doc = buildOpenApiDocument(
      app.routes as RouteDescriptor[],
      API_VERSION,
      `${serverUrl}/api`,
    );

    return c.json(doc);
  });

  const swaggerDocs = swaggerUI({
    title: `Tapiz REST API Docs v${API_VERSION}`,
    url: "/api/openapi.json",

    manuallySwaggerUIHtml: (asset) =>
      buildSwaggerDocsHtml(asset, API_VERSION),
  });

  app.get("/docs", swaggerDocs);

  app.get("/swagger", (c) =>
    c.redirect("/api/docs", 302),
  );
}

// Initialize error telemetry at module load so it runs in both the Node server
// and the Vercel serverless handler. No-op when TELEMETRY_URL is unset. Loads the
// ESM-only SDK via dynamic import; we don't await it here, the error handler
// guards on the SDK being ready.
void initTelemetry();

const app = new Hono().basePath("/api");
app.use("*", correlationId);
app.use("*", secureHeaders());

const clientUrl = process.env.CLIENT_URL ?? "";
const allowedOrigins = clientUrl.split(',').map(url => url.trim()).filter(Boolean);
const devOrigins = process.env.NODE_ENV !== "production"
  ? ["http://localhost:3000", "http://localhost:5173"]
  : [];
const effectiveOrigins = [...allowedOrigins, ...devOrigins];
app.use("*", cors({
  origin: (origin) => effectiveOrigins.length === 0 ? null : (effectiveOrigins.includes(origin) ? origin : null),
  credentials: true,
}));

registerRoutes(app, db);
app.onError(errorHandler);

export { app };
