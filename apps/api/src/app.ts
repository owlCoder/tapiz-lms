import "dotenv/config";

import { Hono } from "hono";
import { cors } from "hono/cors";
import { secureHeaders } from "hono/secure-headers";
import { swaggerUI } from "@hono/swagger-ui";

import { db } from "./Infrastructure/db/index";
import { errorHandler } from "./Presentation/middleware/errorHandler";
import { buildContainer } from "./Infrastructure/di/container";

import type { RouteDescriptor } from "./Presentation/docs";

import { buildSwaggerDocsHtml } from "./Presentation/docsSwagger";
import { buildOpenApiDocument } from "./Presentation/openapi/buildOpenApiDocument";

const API_VERSION =
  process.env.API_VERSION ??
  process.env.npm_package_version ??
  "1.0.0";

const app = new Hono().basePath("/api");

export function registerRoutes(
  app: Hono,
  db: Parameters<typeof buildContainer>[0],
): void {
  const routers = buildContainer(db);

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
  app.route("/admin", routers.admin);
  app.route("/faculty-manager", routers.facultyManager);
  app.route("/versions", routers.versionHistory);
  app.route("/health", routers.health);
  app.route("/maintenance", routers.maintenance);
  app.route("/status", routers.status);
  app.route("/todos", routers.todos);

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

app.get("/", (c) =>
  c.redirect("/api/docs", 302),
);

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