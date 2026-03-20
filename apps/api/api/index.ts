import "reflect-metadata";
import "dotenv/config";
import { app, AppDataSource } from "../src/app";

// Initialize DB once (Vercel reuses function instances)
if (!AppDataSource.isInitialized) {
  AppDataSource.initialize().catch(() => {
    console.error("DB init failed");
  });
}

export default app;
