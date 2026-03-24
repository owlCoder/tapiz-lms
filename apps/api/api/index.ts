import "reflect-metadata";
import "dotenv/config";
import { app, AppDataSource } from "../src/app";
import type { Request, Response } from "express";

// Čuva se promise da drugi pozivi čekaju isti initialize, ne pokreću novi
let initPromise: Promise<void> | null = null;

export default async function handler(req: Request, res: Response): Promise<void> {
  if (!initPromise) {
    initPromise = AppDataSource.isInitialized
      ? Promise.resolve()
      : AppDataSource.initialize()
          .then(() => console.log("[DB] Connected"))
          .catch((err) => {
            // Resetuj promise da sledeći request može pokušati ponovo
            initPromise = null;
            return Promise.reject(err);
          });
  }

  try {
    await initPromise;
  } catch (err) {
    console.error("[DB] Init failed:", err);
    res.status(503).json({ message: "Servis privremeno nedostupan, pokušajte ponovo." });
    return;
  }

  app(req, res);
}