import "reflect-metadata";
import "dotenv/config";

import type { IncomingMessage, ServerResponse } from "http";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { AppDataSource } from "../src/Infrastructure/config/database";
import { buildContainer } from "../src/Infrastructure/di/container";
import { errorHandler } from "../src/Presentation/middleware/errorHandler";
import os from "os";

export const config = { runtime: "nodejs" };

const app = new Hono();
app.use("*", cors({ origin: process.env.CLIENT_URL ?? "*" }));

let initPromise: Promise<void> | null = null;
let routersInitialized = false;

/**
 * Provjerava da li je DataSource zaista povezan i da li konekcija radi.
 * Ako je inicijaliziran, ali je konekcija pukla, vraća false.
 */
async function isDbActuallyConnected(): Promise<boolean> {
  if (!AppDataSource.isInitialized) return false;
  try {
    // Probaj izvršiti jednostavan upit sa kratkim timeout-om
    await AppDataSource.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

/**
 * Inicijalizacija baze i rutera – samo jednom po instanci.
 * Ako je baza već povezana, ne radi ništa.
 */
function ensureDbAndRouters(): Promise<void> {
  // Ako su ruteri već postavljeni i baza je povezana -> odmah
  if (routersInitialized && AppDataSource.isInitialized) {
    // Dodatno provjerimo da li konekcija stvarno radi (opcionalno)
    return isDbActuallyConnected().then(connected => {
      if (connected) return;
      // Ako nije povezana, moramo resetirati stanje i ponovo inicijalizirati
      console.warn("[DB] Connection lost, reconnecting...");
      routersInitialized = false;
      initPromise = null;
      return ensureDbAndRouters();
    });
  }

  if (!initPromise) {
    initPromise = (async () => {
      try {
        // Ako je DataSource već inicijaliziran ali ruteri nisu (rijetko)
        if (AppDataSource.isInitialized && !routersInitialized) {
          console.log("[DB] Already initialized, adding routes...");
        } else if (!AppDataSource.isInitialized) {
          console.log("[DB] Initializing connection...");
          await AppDataSource.initialize();
          console.log("[DB] Connected");
        }

        // Dodajemo rute samo jednom
        if (!routersInitialized) {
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
          routersInitialized = true;
          app.onError(errorHandler);
        }
      } catch (err) {
        initPromise = null;
        throw err;
      }
    })();
  }
  return initPromise;
}

// Health endpoint (ne zahtijeva rute)
app.get("/api/health", async (c) => {
  let dbStatus = "disconnected";
  let dbLatencyMs: number | null = null;
  let poolSize = 0;
  let activeConnections = 0;

  try {
    if (AppDataSource.isInitialized) {
      const start = Date.now();
      await AppDataSource.query("SELECT 1");
      dbLatencyMs = Date.now() - start;
      dbStatus = "connected";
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

  return c.json({
    status: dbStatus === "connected" ? "healthy" : "unhealthy",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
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
      pool: { total: poolSize, active: activeConnections },
    },
    memory: {
      rss_mb: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heap_total_mb: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
      heap_used_mb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      external_mb: Math.round(process.memoryUsage().external / 1024 / 1024),
    },
    system: {
      cpu_load_avg: os.loadavg(),
      total_memory_mb: Math.round(os.totalmem() / 1024 / 1024),
      free_memory_mb: Math.round(os.freemem() / 1024 / 1024),
      memory_usage_percent: Math.round(((os.totalmem() - os.freemem()) / os.totalmem()) * 100),
    },
  });
});

// Bridge za Vercel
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
  res.writeHead(webRes.status, Object.fromEntries(webRes.headers.entries()));
  const responseBody = await webRes.arrayBuffer();
  res.end(Buffer.from(responseBody));
}

// Glavni handler
export default async function handler(req: IncomingMessage, res: ServerResponse) {
  try {
    await ensureDbAndRouters();
  } catch (err) {
    console.error("[DB] Init failed:", err);
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Servis privremeno nedostupan" }));
    return;
  }
  return bridge(req, res);
}