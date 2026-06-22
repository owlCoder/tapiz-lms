import { timingSafeEqual } from "crypto";
import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError, sendSuccess } from "../../middleware/errorHandler";
import { SuccessCode } from "../../../shared/successCode";
import { requireFeature } from "../../middleware/planGuard";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import { IAttendanceService } from "../../../Domain/services/attendance/IAttendanceService";
import {
  attendanceIdParamSchema, attendanceStudentStatsQuerySchema, manualAttendanceBodySchema,
  manualBulkAttendanceBodySchema, scanAttendanceBodySchema, subjectIdQuerySchema,
  allAttendanceQuerySchema, sessionIdParamSchema,
} from "../../schemas/attendanceSchemas";
import { flushAll } from "../../../Infrastructure/cache/attendanceBuffer";

export function createAttendanceRouter(attendanceService: IAttendanceService): Hono {
  const r = new Hono();

  // POST /flush — protected external cron endpoint; requires CRON_SECRET bearer token
  r.post("/flush", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await flushAll();
    return c.json({ ok: true });
  });

  // POST /scan — student scans QR code
  r.post("/scan", authenticate, authorize("student"), async (c) => {
    const body = await parseBody(c, scanAttendanceBodySchema);

    const result = await attendanceService.scan(c.get("user").sub, {
      sessionId: body.sessionId,
      token: body.token,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /my?subjectId=N — student's own attendance
  r.get("/my", authenticate, authorize("student"), async (c) => {
    const { subjectId } = parseQuery(c, subjectIdQuerySchema);
    const result = await attendanceService.getMyAttendance(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /by-session/:sessionId — assistant: all attendances for a specific session
  r.get("/by-session/:sessionId", authenticate, authorize("assistant"), async (c) => {
    const { sessionId } = parseParams(c, sessionIdParamSchema);
    const result = await attendanceService.getBySession(sessionId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /all?subjectId=N&page=1&limit=50 — assistant: paginated attendances for a subject
  r.get("/all", authenticate, authorize("assistant"), async (c) => {
    const { subjectId, page, limit } = parseQuery(c, allAttendanceQuerySchema);
    const result = await attendanceService.getAllBySubjectPaged(subjectId, c.get("user").sub, { page, limit });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /stats?subjectId=N
  r.get("/stats", authenticate, authorize("assistant"), requireFeature("analytics"), async (c) => {
    const { subjectId } = parseQuery(c, subjectIdQuerySchema);
    const result = await attendanceService.getStatsBySubject(subjectId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /student-stats?subjectId=N&page=1&limit=20&search=&sortKey=index&sortDir=asc&absenceThreshold=5
  r.get("/student-stats", authenticate, authorize("assistant"), requireFeature("analytics"), async (c) => {
    const query = parseQuery(c, attendanceStudentStatsQuerySchema);
    const result = await attendanceService.getStudentStatsPaged(
      query.subjectId,
      { page: query.page, limit: query.limit },
      query.search,
      query.sortKey,
      query.sortDir,
      query.absenceThreshold,
      c.get("user").sub,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /matrix?subjectId=N
  r.get("/matrix", authenticate, authorize("assistant"), requireFeature("analytics"), async (c) => {
    const { subjectId } = parseQuery(c, subjectIdQuerySchema);
    const result = await attendanceService.getMatrixBySubject(subjectId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /manual — assistant: manually record a single attendance
  r.post("/manual", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, manualAttendanceBodySchema);

    const result = await attendanceService.manualAdd(
      body.subjectId,
      body.studentId,
      body.sessionId,
      c.get("user").sub,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // POST /manual-bulk — assistant: bulk record attendances
  r.post("/manual-bulk", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, manualBulkAttendanceBodySchema);
    const result = await attendanceService.manualBulkAdd(body.subjectId, body.studentIds, body.sessionId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);

    const { added, duplicates } = result.value;
    return sendSuccess(c, SuccessCode.ATTENDANCES_BULK_ADDED, {
      status: 201,
      params: { added: added.length, duplicates: duplicates.length },
      extra: { added, duplicates },
    });
  });

  // DELETE /:id?subjectId=N
  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id } = parseParams(c, attendanceIdParamSchema);
    const { subjectId } = parseQuery(c, subjectIdQuerySchema);
    const result = await attendanceService.manualDelete(id, subjectId, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Prisustvo obrisano" });
  });

  return r;
}
