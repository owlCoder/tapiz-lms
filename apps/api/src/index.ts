import "reflect-metadata";
import "dotenv/config";
import { serve } from "@hono/node-server";
import { app, AppDataSource } from "./app";

const PORT = parseInt(process.env.PORT ?? "3001", 10);

AppDataSource.initialize()
  .then(() => {
    console.log("[DB] Connected via TypeORM (PostgreSQL)");
    serve({ fetch: app.fetch, port: PORT }, () => {
      console.log(`[Server] Running at http://localhost:${PORT}/api`);
      console.log(`[APIDOC] Running at http://localhost:${PORT}/api/docs`);
    });
  })
  .catch((err) => {
    console.error("[DB] Connection failed:", err);
    process.exit(1);
  });
