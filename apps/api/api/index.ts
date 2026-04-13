import "reflect-metadata";
import "dotenv/config";

import { app } from "../src/app";
import { AppDataSource } from "../src/config/database";
import { buildContainer } from "../src/Infrastructure/di/container";

let initPromise: Promise<void> | null = null;
let routersInitialized = false;

async function ensureDb(): Promise<void> {
  if (!initPromise) {
    initPromise = AppDataSource.isInitialized
      ? Promise.resolve()
      : AppDataSource.initialize()
          .then(() => {
            console.log("[DB] Connected");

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

              routersInitialized = true;
            }
          })
          .catch((err) => {
            initPromise = null;
            return Promise.reject(err);
          });
  }

  await initPromise;
}

export default async function handler(req: Request): Promise<Response> {
  try {
    await ensureDb();
  } catch (err) {
    console.error("[DB] Init failed:", err);

    return new Response(
      JSON.stringify({
        message: "Servis privremeno nedostupan",
      }),
      { status: 503 }
    );
  }

  return app.fetch(req);
}
