import "dotenv/config";
import { serve } from "@hono/node-server";
import { app, startWorkers, stopQuizSubmitWorker } from "./app";
import { pool } from "./Infrastructure/db/index";
import { stopAttendanceFlushWorker } from "./Infrastructure/cache/attendanceBuffer";
import { closeValkeyClient, getReadyValkeyClient } from "./Infrastructure/cache/valkeyClient";
import { getAppLogger } from "./Infrastructure/logging/appLogger";
import { drainBackgroundTasks } from "./Infrastructure/background/backgroundTask";
import { shouldStartBackgroundWorkers, RUNTIME_KIND, ACTIVE_WRITE_RUNTIME } from "./shared/config";

const PORT = parseInt(process.env.PORT ?? "3001", 10);
const DOCS_PORT = process.env.NODE_ENV === "production"
  ? null
  : parseInt(process.env.DOCS_PORT ?? "3000", 10);
const logger = getAppLogger();

if (process.env.NODE_ENV === "production" && (RUNTIME_KIND === null || ACTIVE_WRITE_RUNTIME === null)) {
  logger.warn("Runtime identity unknown at boot (RUNTIME_KIND/ACTIVE_WRITE_RUNTIME missing or invalid) — running standby; request-level gate will reject all unsafe routes", {
    runtimeKind: RUNTIME_KIND,
    activeWriteRuntime: ACTIVE_WRITE_RUNTIME,
  });
}

// Local visual QA and deterministic demo seeding can opt out of cache flushers via
// DISABLE_BACKGROUND_WORKERS. Independently, a standby runtime (RUNTIME_KIND !==
// ACTIVE_WRITE_RUNTIME) never starts workers regardless of that flag — see
// shouldStartBackgroundWorkers() in shared/config.ts.
if (shouldStartBackgroundWorkers()) startWorkers();

// Standalone processes keep these connections for their whole lifetime. Start
// both handshakes at boot so the first real login/scan does not pay a cold
// connection penalty. A dependency failure is reported by readiness and may
// recover without turning a transient outage into a process crash loop.
void Promise.allSettled([
  pool.query("SELECT 1"),
  getReadyValkeyClient().then((client) => client.ping()),
]).then((results) => {
  if (results[0].status === "rejected") logger.warn("PostgreSQL warm-up failed; readiness will retry", results[0].reason);
  if (results[1].status === "rejected") logger.warn("Valkey warm-up failed; readiness will retry", results[1].reason);
});

// Listening does not depend on warm-up success; readiness remains authoritative.
const apiServer = serve({ fetch: app.fetch, port: PORT }, () => {});
const docsServer = DOCS_PORT && DOCS_PORT !== PORT
  ? serve({ fetch: app.fetch, port: DOCS_PORT }, () => {})
  : null;
logger.info("Tapiz API servers started", { apiPort: PORT, docsPort: DOCS_PORT });

let shuttingDown = false;

async function closeServer(server: typeof apiServer | null): Promise<void> {
  if (!server?.listening) return;

  await new Promise<void>((resolve, reject) => {
    const forceClose = setTimeout(() => {
      const closable = server as typeof server & { closeAllConnections?: () => void };
      closable.closeAllConnections?.();
      resolve();
    }, 15_000);
    forceClose.unref?.();

    server.close((error) => {
      clearTimeout(forceClose);
      if (error) reject(error);
      else resolve();
    });
  });
}

async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;

  // Stop accepting work first. Existing requests get a bounded window to finish
  // before their database and cache dependencies are closed.
  await Promise.all([closeServer(apiServer), closeServer(docsServer)]);
  await stopAttendanceFlushWorker().catch((err) => logger.error("Attendance flush worker shutdown failed", err));
  await stopQuizSubmitWorker().catch((err) => logger.error("Quiz submit flush worker shutdown failed", err));
  await drainBackgroundTasks();
  await pool.end().catch((err) => logger.error("DB pool shutdown failed", err));
  await closeValkeyClient().catch((err) => logger.error("Valkey shutdown failed", err));
}

const exitAfterShutdown = () => {
  void shutdown()
    .then(() => process.exit(0))
    .catch((error) => {
      logger.error("Graceful shutdown failed", error);
      process.exit(1);
    });
};
process.on("SIGTERM", exitAfterShutdown);
process.on("SIGINT", exitAfterShutdown);
// Nodemon uses SIGUSR2 for a reload. Closing both listeners first prevents
// EADDRINUSE when the replacement process starts on Windows.
process.once("SIGUSR2", async () => {
  await shutdown();
  process.kill(process.pid, "SIGUSR2");
});
