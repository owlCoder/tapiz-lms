import "dotenv/config";

import type { IncomingMessage, ServerResponse } from "http";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { db, pool } from "../src/Infrastructure/db/index";
import { buildContainer } from "../src/Infrastructure/di/container";
import { errorHandler } from "../src/Presentation/middleware/errorHandler";
import { docsHtml } from "../src/core/docs";
import { stopAttendanceFlushWorker } from "../src/Infrastructure/cache/attendanceBuffer";

export const config = { runtime: "nodejs" };

const app = new Hono();
app.use("*", cors({ origin: process.env.CLIENT_URL ?? "*" }));

let routersInitialized = false;

function ensureRouters(): void {
  if (routersInitialized) return;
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
  app.route("/api/materials",     routers.material);
  app.route("/api/versions",      routers.versionHistory);
  app.route("/api/health",        routers.health);
  app.route("/api/maintenance",   routers.maintenance);
  app.get("/",         (c) => c.html(docsHtml));
  app.get("/api/docs", (c) => c.html(docsHtml));
  app.onError(errorHandler);
  routersInitialized = true;
}

ensureRouters();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return bridge(req, res);
}

process.on("SIGTERM", async () => {
  console.log("[SIGTERM] Flushing attendance buffer...");
  await stopAttendanceFlushWorker().catch(console.error);
  await pool.end().catch(console.error);
  console.log("[SIGTERM] Shutdown complete");
});

async function bridge(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const proto = (req.headers["x-forwarded-proto"] as string) ?? "https";
  const host = req.headers.host ?? "localhost";
  const url = `${proto}://${host}${req.url}`;

  const body = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) value.forEach((v) => headers.append(key, v));
    else headers.set(key, value);
  }

  const method = req.method ?? "GET";
  const webReq = new Request(url, {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : new Uint8Array(body),
  });

  const webRes = await app.fetch(webReq);
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  const responseBody = await webRes.arrayBuffer();
  res.end(Buffer.from(responseBody));
}
