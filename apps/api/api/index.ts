import "reflect-metadata";
import "dotenv/config";

import type { IncomingMessage, ServerResponse } from "http";
import { getRequestListener } from "@hono/node-server";
import { Hono } from "hono";
import { cors } from "hono/cors";
import { AppDataSource } from "../src/config/database";
import { buildContainer } from "../src/Infrastructure/di/container";
import { errorHandler } from "../src/Presentation/middleware/errorHandler";

export const config = { runtime: "nodejs" };

const app = new Hono();
app.use("*", cors({ origin: process.env.CLIENT_URL ?? "*" }));

let initialized = false;
let initPromise: Promise<void> | null = null;
let listener: ((req: IncomingMessage, res: ServerResponse) => Promise<void>) | null = null;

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
        app.get("/api/health", (c) => c.json({ status: "ok" }));
        app.onError(errorHandler);

        // ✅ create listener AFTER routes are registered
        listener = getRequestListener(app.fetch);
        initialized = true;
      })
      .catch((err) => {
        initPromise = null;
        throw err;
      });
  }
  return initPromise;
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
  return listener!(req, res);
}