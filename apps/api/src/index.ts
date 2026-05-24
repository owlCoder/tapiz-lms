import "dotenv/config";
import { serve } from "@hono/node-server";
import { app } from "./app";
import { pool } from "./Infrastructure/db/index";
import { stopAttendanceFlushWorker } from "./Infrastructure/cache/attendanceBuffer";
import { startWorkers } from "./Infrastructure/di/container";

const PORT = parseInt(process.env.PORT ?? "3001", 10);
startWorkers();

// pg Pool establishes connections lazily — just start the server directly
serve({ fetch: app.fetch, port: PORT }, () => {
  console.log(`[Server] Running at http://localhost:${PORT}/api`);
  console.log(`[APIDOC] Running at http://localhost:${PORT}/api/docs`);
});

async function shutdown() {
  await stopAttendanceFlushWorker().catch(console.error);
  await pool.end().catch(console.error);
}

process.on("SIGTERM", shutdown);
process.on("SIGINT",  () => shutdown().then(() => process.exit(0)));
