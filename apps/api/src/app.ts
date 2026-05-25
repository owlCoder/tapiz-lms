import "dotenv/config";

import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { swaggerUI } from "@hono/swagger-ui";

import { db } from "@Infrastructure/db/index";
import { errorHandler } from "@Presentation/middleware/errorHandler";
import { buildContainer } from "@Infrastructure/di/container";

import type { RouteDescriptor } from "@Presentation/docs";

import { buildSwaggerDocsHtml } from "@Presentation/docsSwagger";
import { buildOpenApiDocument } from "@Presentation/openapi/buildOpenApiDocument";

const API_VERSION =
  process.env.API_VERSION ??
  process.env.npm_package_version ??
  "1.0.0";

export function registerRoutes(
  app: Hono,
  db: Parameters<typeof buildContainer>[0],
): void {
  const routers = buildContainer(db);

  app.route("/api/auth", routers.auth);
  app.route("/api/sessions", routers.session);
  app.route("/api/attendance", routers.attendance);
  app.route("/api/students", routers.student);
  app.route("/api/subjects", routers.subject);
  app.route("/api/notifications", routers.notification);
  app.route("/api/reports", routers.report);
  app.route("/api/assistants", routers.assistant);
  app.route("/api/score-sheets", routers.scoreSheet);
  app.route("/api/forms", routers.form);
  app.route("/api/posts", routers.post);
  app.route("/api/materials", routers.material);
  app.route("/api/public/materials", routers.publicMaterial);
  app.route("/api/knowledge", routers.knowledge);
  app.route("/api/institutions", routers.institution);
  app.route("/api/admin", routers.admin);
  app.route("/api/faculty-manager", routers.facultyManager);
  app.route("/api/versions", routers.versionHistory);
  app.route("/api/health", routers.health);
  app.route("/api/maintenance", routers.maintenance);
  app.route("/api/status", routers.status);
  app.route("/api/todos", routers.todos);

  app.get("/api/openapi.json", (c) => {
    const reqUrl = new URL(c.req.url);
    const serverUrl = `${reqUrl.protocol}//${reqUrl.host}`;

    const doc = buildOpenApiDocument(
      app.routes as RouteDescriptor[],
      API_VERSION,
      serverUrl,
    );

    return c.json(doc);
  });

  const swaggerDocs = swaggerUI({
    title: `Tapiz REST API Docs v${API_VERSION}`,
    url: "/api/openapi.json",
    manuallySwaggerUIHtml: (asset) =>
      buildSwaggerDocsHtml(asset, API_VERSION),
  });

  app.get("/api/docs", swaggerDocs);

  app.get("/api/swagger", (c) =>
    c.redirect("/api/docs", 302),
  );

  app.get("/", (c) =>
    c.redirect("/api/docs", 302),
  );
}

const app = new Hono();

app.use("*", secureHeaders());

const allowedOrigins =
  process.env.CLIENT_URL
    ?.split(",")
    .map((url) => url.trim().replace(/\/$/, "")) ?? [];

app.use(
  "*",
  cors({
    origin: (origin) => {
      if (!origin) {
        return "*";
      }

      const normalizedOrigin = origin.replace(/\/$/, "");

      if (
        allowedOrigins.length === 0 ||
        allowedOrigins.includes(normalizedOrigin)
      ) {
        return origin;
      }

      return null;
    },

    credentials: true,

    allowMethods: [
      "GET",
      "POST",
      "PUT",
      "PATCH",
      "DELETE",
      "OPTIONS",
    ],

    allowHeaders: [
      "Content-Type",
      "Authorization",
      "X-Requested-With",
      "Accept",
      "Origin",
    ],
  }),
);

app.options("*", cors());

app.use("*", async (c, next) => {
  console.log(
    `[${new Date().toISOString()}]`,
    c.req.method,
    c.req.path,
  );

  await next();
});

registerRoutes(app, db);

app.notFound((c) => {
  return c.json(
    {
      success: false,
      message: "Route not found",
      path: c.req.path,
    },
    404,
  );
});

app.onError(errorHandler);

export { app };