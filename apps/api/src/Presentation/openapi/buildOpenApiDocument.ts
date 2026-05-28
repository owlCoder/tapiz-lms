import { z } from "zod";
import type { ZodTypeAny } from "zod";
import * as authSchemas from "../schemas/auth/authSchemas";
import * as subjectSchemas from "../schemas/subjectSchemas";
import * as sessionSchemas from "../schemas/sessionSchemas";
import * as scoreSheetSchemas from "../schemas/scoresheet/scoreSheetSchemas";
import * as formSchemas from "../schemas/formSchemas";
import * as todoSchemas from "../schemas/todoSchemas";
import * as adminSchemas from "../schemas/admin/adminSchemas";
import * as facultyManagerSchemas from "../schemas/faculty-manager/facultyManagerSchemas";
import * as newsSchemas from "../schemas/newsSchemas";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import type { RouteDescriptor } from "../docs";

const SCHEMA_MODULES: Record<string, Record<string, unknown>> = {
  "../schemas/auth/authSchemas": authSchemas,
  "../schemas/subjectSchemas": subjectSchemas,
  "../schemas/sessionSchemas": sessionSchemas,
  "../schemas/scoresheet/scoreSheetSchemas": scoreSheetSchemas,
  "../schemas/formSchemas": formSchemas,
  "../schemas/todoSchemas": todoSchemas,
  "../schemas/admin/adminSchemas": adminSchemas,
  "../schemas/faculty-manager/facultyManagerSchemas": facultyManagerSchemas,
  "../schemas/newsSchemas": newsSchemas,
};

type SchemaRef = {
  source: string;
  exportName: string;
};

const ROUTE_FILE_BASES: Record<string, string> = {
  "authRoutes.ts": "/api/auth",
  "subjectRoutes.ts": "/api/subjects",
  "sessionRoutes.ts": "/api/sessions",
  "scoreSheetRoutes.ts": "/api/score-sheets",
  "formRoutes.ts": "/api/forms",
  "todoRoutes.ts": "/api/todos",
  "adminRoutes.ts": "/api/admin",
  "facultyManagerRoutes.ts": "/api/faculty-manager",
  "newsRoutes.ts": "/api/news",
};

let cachedBodySchemaMap: Map<string, SchemaRef> | null = null;

function normalizePath(p: string): string {
  const clean = p.startsWith("/") ? p : `/${p}`;
  return clean.replace(/\/+/g, "/");
}

function joinPath(base: string, local: string): string {
  if (local === "/") return normalizePath(base);
  return normalizePath(`${base}/${local.replace(/^\//, "")}`);
}

function toRouteKey(method: string, pathValue: string): string {
  return `${method.toUpperCase()} ${normalizePath(pathValue)}`;
}

function extractSchemaImports(fileContent: string): Map<string, SchemaRef> {
  const result = new Map<string, SchemaRef>();
  const importRegex = /import\s*\{([\s\S]*?)\}\s*from\s*["']([^"']+)["'];/g;

  for (const match of fileContent.matchAll(importRegex)) {
    const rawSpecifiers = match[1] ?? "";
    const source = match[2] ?? "";
    if (!source.includes("/schemas/")) continue;

    const specifiers = rawSpecifiers
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);

    for (const spec of specifiers) {
      const asMatch = spec.match(/^(\w+)\s+as\s+(\w+)$/);
      if (asMatch) {
        const [, exportName, localName] = asMatch;
        result.set(localName, { source, exportName });
        continue;
      }
      const single = spec.match(/^(\w+)$/);
      if (single) result.set(single[1], { source, exportName: single[1] });
    }
  }

  return result;
}

function scanBodySchemas(): Map<string, SchemaRef> {
  const map = new Map<string, SchemaRef>();

  for (const [routeFile, basePath] of Object.entries(ROUTE_FILE_BASES)) {
    const absPath = path.join(process.cwd(), "src", "Presentation", "routes", routeFile);
    if (!existsSync(absPath)) continue;

    const content = readFileSync(absPath, "utf8");
    const imports = extractSchemaImports(content);

    const routeRegex = /r\.(get|post|put|patch|delete)\(\s*["']([^"']+)["'][\s\S]*?async\s*\(\s*c\s*\)\s*=>\s*\{([\s\S]*?)\}\s*\);/g;

    for (const routeMatch of content.matchAll(routeRegex)) {
      const method = (routeMatch[1] ?? "get").toUpperCase();
      const localPath = routeMatch[2] ?? "/";
      const body = routeMatch[3] ?? "";

      const parseBodyMatch = body.match(/parseBody\(\s*c\s*,\s*(\w+)\s*\)/);
      if (!parseBodyMatch) continue;

      const localSchemaName = parseBodyMatch[1];
      const ref = imports.get(localSchemaName);
      if (!ref) continue;

      const fullPath = joinPath(basePath, localPath);
      map.set(toRouteKey(method, fullPath), ref);
    }
  }

  return map;
}

function resolveSchema(ref: SchemaRef): ZodTypeAny | null {
  const sourceModule = SCHEMA_MODULES[ref.source];
  if (!sourceModule) return null;
  const candidate = sourceModule[ref.exportName];
  if (!candidate || typeof candidate !== "object") return null;
  if (typeof (candidate as ZodTypeAny).safeParse !== "function") return null;
  return candidate as ZodTypeAny;
}

function buildPaths(
  routes: ReadonlyArray<RouteDescriptor>,
  bodySchemaMap: Map<string, SchemaRef>,
): Record<string, Record<string, unknown>> {
  const paths: Record<string, Record<string, unknown>> = {};

  for (const r of routes) {
    const method = (r.method ?? "GET").toLowerCase();
    const methodUpper = method.toUpperCase();
    const pathValue = normalizePath(r.path ?? "/");

    if (pathValue === "/" || pathValue === "/api/docs" || pathValue === "/api/openapi.json" || pathValue === "/api/swagger") continue;
    if (pathValue === "*" || pathValue === "/*") continue;

    const key = toRouteKey(methodUpper, pathValue);
    const schemaRef = bodySchemaMap.get(key);
    const schema = schemaRef ? resolveSchema(schemaRef) : null;

    if (!paths[pathValue]) paths[pathValue] = {};

    const operation: Record<string, unknown> = {
      operationId: `${method}_${pathValue.replace(/[^a-zA-Z0-9]/g, "_")}`,
      tags: [pathValue.split("/").filter(Boolean)[1] ?? "api"],
      responses: {
        "200": {
          description: "Success",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SuccessResponse" },
            },
          },
        },
        "400": { description: "Bad Request", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        "401": { description: "Unauthorized", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        "403": { description: "Forbidden", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        "404": { description: "Not Found", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
        "500": { description: "Server Error", content: { "application/json": { schema: { $ref: "#/components/schemas/ErrorResponse" } } } },
      },
    };

    if (method === "post") {
      (operation.responses as Record<string, unknown>)["201"] = {
        description: "Created",
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/SuccessResponse" },
          },
        },
      };
    }

    if (schema) {
      operation.requestBody = {
        required: true,
        content: {
          "application/json": {
            schema: z.toJSONSchema(schema),
          },
        },
      };
    }

    paths[pathValue][method] = operation;
  }

  return paths;
}

export function buildOpenApiDocument(
  routes: ReadonlyArray<RouteDescriptor>,
  apiVersion: string,
  serverUrl?: string,
): Record<string, unknown> {
  if (!cachedBodySchemaMap) cachedBodySchemaMap = scanBodySchemas();
  const bodySchemaMap = cachedBodySchemaMap;
  const paths = buildPaths(routes, bodySchemaMap);

  return {
    openapi: "3.0.3",
    info: {
      title: "Tapiz REST API",
      version: apiVersion,
      description: "Auto-generated OpenAPI from registered routes and Zod request schemas.",
    },
    servers: serverUrl ? [{ url: serverUrl }] : undefined,
    paths,
    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
      schemas: {
        ErrorResponse: {
          type: "object",
          properties: {
            error: { type: "string" },
          },
          required: ["error"],
        },
        SuccessResponse: {
          type: "object",
          additionalProperties: true,
        },
      },
    },
  };
}
