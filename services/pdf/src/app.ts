import "dotenv/config";
import { Hono } from "hono";
import type { Context } from "hono";
import { cors } from "hono/cors";
import { bodyLimit } from "hono/body-limit";
import { errorHandler } from "./middleware/errorHandler";
import { requireLmsUser, STAFF_ROLES } from "./middleware/lmsAuth";
import { statsRouter } from "./routes/statsRoute";
import { scoresheetRouter } from "./routes/scoresheetRoute";
import { attendancesRouter } from "./routes/attendancesRoute";
import { rosterRouter } from "./routes/rosterRoute";
import { formsRouter } from "./routes/formsRoute";
import { sessionsRouter } from "./routes/sessionsRoute";
import { questionBankRouter } from "./routes/questionBankRoute";
import { quizScoresRouter } from "./routes/quizScoresRoute";
import { teamsRouter } from "./routes/teamsRoute";
import { invoiceRouter } from "./routes/invoiceRoute";
import { transcriptRouter } from "./routes/transcriptRoute";
import { timetableRouter } from "./routes/timetableRoute";
import { roomOccupancyRouter } from "./routes/roomOccupancyRoute";
import { academicCalendarRouter } from "./routes/academicCalendarRoute";
import { docsHtml } from "./core/docs";

const app = new Hono();

const allowedOrigins = process.env.CLIENT_URL?.split(",").map((u) => u.trim()) ?? ["*"];
app.use("*", cors({ origin: allowedOrigins }));

app.use("/api/pdf/*", bodyLimit({ maxSize: 50 * 1024 * 1024 }));

// Every generating route needs a caller. Browser-called exports are guarded here, with the roles
// that the LMS UI offers each export to; the server-to-server routes below check `x-api-secret`
// themselves and take no user token.
const staffOnly = requireLmsUser(STAFF_ROLES);
const studentOnly = requireLmsUser(["student"]);

function mountExport(path: string, guard: typeof staffOnly, router: Hono): void {
  app.use(`${path}/*`, guard);
  app.route(path, router);
}

mountExport("/api/pdf/stats",         staffOnly,   statsRouter);
mountExport("/api/pdf/scoresheet",    staffOnly,   scoresheetRouter);
mountExport("/api/pdf/attendances",   staffOnly,   attendancesRouter);
mountExport("/api/pdf/roster",        staffOnly,   rosterRouter);
mountExport("/api/pdf/forms",         staffOnly,   formsRouter);
mountExport("/api/pdf/sessions",      staffOnly,   sessionsRouter);
mountExport("/api/pdf/question-bank", staffOnly,   questionBankRouter);
mountExport("/api/pdf/quiz-scores",   staffOnly,   quizScoresRouter);
mountExport("/api/pdf/teams",         staffOnly,   teamsRouter);
mountExport("/api/pdf/transcript",    studentOnly, transcriptRouter);

app.route("/api/pdf/invoice",           invoiceRouter);
app.route("/api/pdf/timetable",         timetableRouter);
app.route("/api/pdf/room-occupancy",    roomOccupancyRouter);
app.route("/api/pdf/academic-calendar", academicCalendarRouter);

app.get("/api/health", (c: Context) => c.json({ status: "ok", ts: new Date().toISOString() }));
app.get("/",           (c: Context) => c.html(docsHtml));
app.get("/api/docs",   (c: Context) => c.html(docsHtml));

app.onError(errorHandler);

export { app };
