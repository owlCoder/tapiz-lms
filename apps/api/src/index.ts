import "dotenv/config";
import { serve } from "@hono/node-server";
import { app, startWorkers, stopQuizSubmitWorker } from "./app";
import { pool } from "./Infrastructure/db/index";
import { stopAttendanceFlushWorker } from "./Infrastructure/cache/attendanceBuffer";
import { closeValkeyClient } from "./Infrastructure/cache/valkeyClient";
import { getAppLogger } from "./Infrastructure/logging/appLogger";

const PORT = parseInt(process.env.PORT ?? "3001", 10);
const DOCS_PORT = process.env.NODE_ENV === "production"
  ? null
  : parseInt(process.env.DOCS_PORT ?? "3000", 10);
// Local visual QA and deterministic demo seeding can opt out of cache flushers. Production keeps
// the safe default (workers on); this flag only prevents existing buffered events from changing
// while a developer is inspecting a read-only screen.
if (process.env.DISABLE_BACKGROUND_WORKERS !== "true") startWorkers();
const logger = getAppLogger();

// pg Pool establishes connections lazily — just start the server directly
const apiServer = serve({ fetch: app.fetch, port: PORT }, () => {});
const docsServer = DOCS_PORT && DOCS_PORT !== PORT
  ? serve({ fetch: app.fetch, port: DOCS_PORT }, () => {})
  : null;
logger.info("Tapiz API servers started", { apiPort: PORT, docsPort: DOCS_PORT });

let shuttingDown = false;
async function shutdown() {
  if (shuttingDown) return;
  shuttingDown = true;
  apiServer.close();
  docsServer?.close();
  await stopAttendanceFlushWorker().catch((err) => logger.error("Attendance flush worker shutdown failed", err));
  await stopQuizSubmitWorker().catch((err) => logger.error("Quiz submit flush worker shutdown failed", err));
  await pool.end().catch((err) => logger.error("DB pool shutdown failed", err));
  await closeValkeyClient().catch((err) => logger.error("Valkey shutdown failed", err));
}

const exitAfterShutdown = () => shutdown().then(() => process.exit(0));
process.on("SIGTERM", exitAfterShutdown);
process.on("SIGINT", exitAfterShutdown);
// Nodemon uses SIGUSR2 for a reload. Closing both listeners first prevents
// EADDRINUSE when the replacement process starts on Windows.
process.once("SIGUSR2", async () => {
  await shutdown();
  process.kill(process.pid, "SIGUSR2");
});
