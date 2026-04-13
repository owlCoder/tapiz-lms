import "reflect-metadata";
import "dotenv/config";
import type { IncomingMessage, ServerResponse } from "http";
import { handle } from "@hono/node-server/vercel";
import { app, AppDataSource } from "../src/app";

// Reuse single DB init promise across Vercel serverless invocations
let initPromise: Promise<void> | null = null;

async function ensureDb(): Promise<void> {
  if (!initPromise) {
    initPromise = AppDataSource.isInitialized
      ? Promise.resolve()
      : AppDataSource.initialize()
          .then(() => console.log("[DB] Connected"))
          .catch((err) => {
            initPromise = null;
            return Promise.reject(err);
          });
  }
  await initPromise;
}

const honoHandler = handle(app);

export default async function vercelHandler(
  req: IncomingMessage,
  res: ServerResponse,
): Promise<void> {
  try {
    await ensureDb();
  } catch (err) {
    console.error("[DB] Init failed:", err);
    res.writeHead(503, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ message: "Servis privremeno nedostupan, pokušajte ponovo." }));
    return;
  }
  return honoHandler(req, res);
}
