import "reflect-metadata";
import "dotenv/config";

import type { IncomingMessage, ServerResponse } from "http";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { AppDataSource } from "../src/config/database";
import { buildContainer } from "../src/Infrastructure/di/container";
import { errorHandler } from "../src/Presentation/middleware/errorHandler";
import os from "os";

export const config = { runtime: "nodejs" };

const app = new Hono();
app.use("*", cors({ origin: process.env.CLIENT_URL ?? "*" }));

let initialized = false;
let initPromise: Promise<void> | null = null;

function ensureDb(): Promise<void> {
  if (initialized) return Promise.resolve();
  if (!initPromise) {
    initPromise = AppDataSource.initialize()
      .then(() => {
        console.log("[DB] Connected");
        const routers = buildContainer(AppDataSource);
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
        app.route("/api/versions", routers.versionHistory);

        // Health status endpoint
        app.get("/api/health", async (c) => {
          const start = Date.now();
          let dbStatus = "disconnected";
          let dbLatencyMs: number | null = null;
          let poolSize = 0;
          let activeConnections = 0;

          try {
            if (AppDataSource.isInitialized) {
              const queryStart = Date.now();
              await AppDataSource.query("SELECT 1");
              dbLatencyMs = Date.now() - queryStart;
              dbStatus = "connected";

              // Get connection pool stats (TypeORM + pg)
              const driver = AppDataSource.driver as any;
              if (driver?.pool) {
                poolSize = driver.pool.totalCount ?? 0;
                activeConnections = driver.pool.idleCount !== undefined
                  ? driver.pool.totalCount - driver.pool.idleCount
                  : 0;
              }
            } else {
              dbStatus = "not_initialized";
            }
          } catch (err) {
            dbStatus = "error";
            console.error("[Health] DB check failed:", err);
          }

          const uptimeSeconds = process.uptime();
          const memoryUsage = process.memoryUsage();
          const cpuLoad = os.loadavg(); // 1, 5, 15 min averages
          const totalMemory = os.totalmem();
          const freeMemory = os.freemem();

          return c.json({
            status: dbStatus === "connected" ? "healthy" : "unhealthy",
            timestamp: new Date().toISOString(),
            uptime: uptimeSeconds,
            service: "evident-rest-api",
            version: process.env.NPM_PACKAGE_VERSION ?? "1.0.0",
            environment: process.env.NODE_ENV ?? "development",
            node: {
              version: process.version,
              platform: os.platform(),
              arch: os.arch(),
            },
            database: {
              status: dbStatus,
              latency_ms: dbLatencyMs,
              pool: {
                total: poolSize,
                active: activeConnections,
              },
            },
            memory: {
              rss_mb: Math.round(memoryUsage.rss / 1024 / 1024),
              heap_total_mb: Math.round(memoryUsage.heapTotal / 1024 / 1024),
              heap_used_mb: Math.round(memoryUsage.heapUsed / 1024 / 1024),
              external_mb: Math.round(memoryUsage.external / 1024 / 1024),
            },
            system: {
              cpu_load_avg: cpuLoad,
              total_memory_mb: Math.round(totalMemory / 1024 / 1024),
              free_memory_mb: Math.round(freeMemory / 1024 / 1024),
              memory_usage_percent: Math.round(((totalMemory - freeMemory) / totalMemory) * 100),
            },
          });
        });

        app.onError(errorHandler);
        initialized = true;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
}

// Manually convert Node IncomingMessage → Web Request → call app.fetch → pipe response back
async function bridge(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const proto = (req.headers["x-forwarded-proto"] as string) ?? "https";
  const host = req.headers.host ?? "localhost";
  const url = `${proto}://${host}${req.url}`;

  // Read body manually from the stream
  const body = await new Promise<Buffer>((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", reject);
  });

  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      value.forEach((v) => headers.append(key, v));
    } else {
      headers.set(key, value);
    }
  }

  const method = req.method ?? "GET";
  const webReq = new Request(url, {
    method,
    headers,
    body: method === "GET" || method === "HEAD" ? undefined : new Uint8Array(body),
  });

  const webRes = await app.fetch(webReq);

  res.writeHead(
    webRes.status,
    Object.fromEntries(webRes.headers.entries())
  );
  const responseBody = await webRes.arrayBuffer();
  res.end(Buffer.from(responseBody));
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureDb();
  } catch (err) {
    console.error("[DB] Init failed:", err);
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Servis privremeno nedostupan" }));
    return;
  }
  return bridge(req, res);
}