import 'module-alias/register';
import "dotenv/config";
import type { IncomingMessage, ServerResponse } from "http";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { db, pool } from "../src/Infrastructure/db/index";
import { registerRoutes } from "../src/app";
import { stopAttendanceFlushWorker } from "../src/Infrastructure/cache/attendanceBuffer";
import { getAppLogger } from "../src/Infrastructure/logging/appLogger";

export const config = { runtime: "nodejs" };

const app = new Hono();
const allowedOrigins = process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? [];
app.use("*", cors({
  origin: (origin) => allowedOrigins.length === 0 ? '*' : (allowedOrigins.includes(origin) ? origin : allowedOrigins[0]),
  credentials: true,
}));

registerRoutes(app, db);
const logger = getAppLogger();

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  return bridge(req, res);
}

process.on("SIGTERM", async () => {
  logger.info("[SIGTERM] Flushing attendance buffer...");
  await stopAttendanceFlushWorker().catch((err) => logger.error("Attendance flush worker shutdown failed", err));
  await pool.end().catch((err) => logger.error("DB pool shutdown failed", err));
  logger.info("[SIGTERM] Shutdown complete");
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