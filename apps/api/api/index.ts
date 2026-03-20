import "reflect-metadata";
import "dotenv/config";
import { app, AppDataSource } from "../src/app";
import type { Request, Response } from "express";

let initialized = false;

export default async function handler(req: Request, res: Response): Promise<void> {
  if (!initialized) {
    if (!AppDataSource.isInitialized) {
      await AppDataSource.initialize();
      console.log("Database connected");
    }
    initialized = true;
  }

  app(req, res);
}