import "dotenv/config";
import { serve } from "@hono/node-server";
import { app } from "./app";
import { pool } from "./Infrastructure/db/index";
import { stopAttendanceFlushWorker } from "./Infrastructure/cache/attendanceBuffer";
import { startWorkers } from "./Infrastructure/di/container";
import { getAppLogger } from "./Infrastructure/logging/appLogger";

const PORT = parseInt(process.env.PORT ?? "3001", 10);
startWorkers();
const logger = getAppLogger();

// pg Pool establishes connections lazily — just start the server directly
serve({ fetch: app.fetch, port: PORT }, () => {
  logger.info(`Running at http://localhost:${PORT}/api`);
  logger.info(`Running at http://localhost:${PORT}/api/docs`);
});

async function shutdown() {
  await stopAttendanceFlushWorker().catch((err) => logger.error("Attendance flush worker shutdown failed", err));
  await pool.end().catch((err) => logger.error("DB pool shutdown failed", err));
}

process.on("SIGTERM", () => shutdown().then(() => process.exit(0)));
process.on("SIGINT",  () => shutdown().then(() => process.exit(0)));
