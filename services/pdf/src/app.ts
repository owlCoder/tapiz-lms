import "dotenv/config";
import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { statsRouter } from "./routes/statsRoute";
import { scoresheetRouter } from "./routes/scoresheetRoute";
import { attendancesRouter } from "./routes/attendancesRoute";
import { rosterRouter } from "./routes/rosterRoute";
import { formsRouter } from "./routes/formsRoute";
import { sessionsRouter } from "./routes/sessionsRoute";
import { questionBankRouter } from "./routes/questionBankRoute";
import { quizScoresRouter } from "./routes/quizScoresRoute";
import { documentRouter } from "./routes/documentRoute";
import { teamsRouter } from "./routes/teamsRoute";
import { invoiceRouter } from "./routes/invoiceRoute";
import { transcriptRouter } from "./routes/transcriptRoute";
import { timetableRouter } from "./routes/timetableRoute";
import { roomOccupancyRouter } from "./routes/roomOccupancyRoute";
import { deckRouter } from "./routes/deckRoute";
import { docsHtml } from "./core/docs";

const app = new Hono();

const allowedOrigins = process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

app.use("/api/pdf/*", bodyLimit({ maxSize: 50 * 1024 * 1024 }));

app.route("/api/pdf/stats",        statsRouter);
app.route("/api/pdf/scoresheet",   scoresheetRouter);
app.route("/api/pdf/attendances",  attendancesRouter);
app.route("/api/pdf/roster",       rosterRouter);
app.route("/api/pdf/forms",        formsRouter);
app.route("/api/pdf/sessions",     sessionsRouter);
app.route("/api/pdf/question-bank", questionBankRouter);
app.route("/api/pdf/quiz-scores",   quizScoresRouter);
app.route("/api/pdf/document",      documentRouter);
app.route("/api/pdf/teams",         teamsRouter);
app.route("/api/pdf/invoice",       invoiceRouter);
app.route("/api/pdf/transcript",    transcriptRouter);
app.route("/api/pdf/timetable",     timetableRouter);
app.route("/api/pdf/room-occupancy", roomOccupancyRouter);
app.route("/api/pdf/deck",          deckRouter);

app.get("/api/health", (c: Context) => c.json({ status: "ok", ts: new Date().toISOString() }));
app.get("/",           (c: Context) => c.html(docsHtml));
app.get("/api/docs",   (c: Context) => c.html(docsHtml));

app.onError(errorHandler);

export { app };
