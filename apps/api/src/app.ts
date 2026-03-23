import "reflect-metadata";
import "dotenv/config";
import express from "express";
import cors from "cors";
import { AppDataSource } from "./config/database";
import { authRoutes, sessionRoutes, attendanceRoutes, studentRoutes, subjectRoutes, notificationRoutes, reportRoutes, assistantRoutes, scoreSheetRoutes } from "./routes";
import formRoutes from "./routes/formRoutes";
import { errorHandler } from "./middlewares/errorHandler";

const app = express();

// CORS — allow only configured client origin
app.use(cors({ origin: process.env.CLIENT_URL ?? "*" }));
app.use(express.json());

// Routes
app.use("/api/auth",          authRoutes);
app.use("/api/sessions",      sessionRoutes);
app.use("/api/attendance",    attendanceRoutes);
app.use("/api/students",      studentRoutes);
app.use("/api/subjects",      subjectRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports",       reportRoutes);
app.use("/api/assistants",    assistantRoutes);
app.use("/api/score-sheets",  scoreSheetRoutes);
app.use("/api/forms",         formRoutes);

// Health endpoint
app.get("/api/health", (_req, res) => res.json({ status: "ok", ts: new Date().toISOString() }));

// Global error handler — must be last
app.use(errorHandler);

export { app, AppDataSource };
