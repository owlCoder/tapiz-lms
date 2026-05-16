import { Hono } from "hono";
import { rateLimiter } from "hono-rate-limiter";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, requireBody, requireIntQuery, parsePageQuery } from "../middleware/params";
import { IAttendanceService } from "../../Domain/services/facades/IAttendanceService";

// 5 attempts per student per minute — covers legitimate retry after network error,
// blocks runaway clients that would otherwise saturate the Valkey/DB connection pools.
const scanRateLimiter = rateLimiter({
  windowMs: 60_000,
  limit: 5,
  standardHeaders: "draft-6",
  keyGenerator: (c) => {
    // Key by student ID from JWT (set by authenticate middleware before this runs).
    // IP-based keying would block all students behind the same university NAT.
    const user = c.get("user") as { sub: number } | undefined;
    return user ? `scan:${user.sub}` : c.req.header("x-forwarded-for") ?? "unknown";
  },
});

export function createAttendanceRouter(attendanceService: IAttendanceService): Hono {
  const r = new Hono();

  // POST /scan — student scans QR code
  r.post("/scan", authenticate, authorize("student"), scanRateLimiter, async (c) => {
    const body = await requireBody(c, "sessionId", "token");
    if (!body) return c.res; // requireBody already sent 400

    const result = await attendanceService.scan(c.get("user").sub, {
      sessionId: parseInt(String(body.sessionId)),
      token:     String(body.token),
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /my?subjectId=N — student's own attendance
  r.get("/my", authenticate, authorize("student"), async (c) => {
    const subjectId = requireIntQuery(c, "subjectId");
    if (subjectId === null) return c.res;

    const result = await attendanceService.getMyAttendance(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /all?subjectId=N — assistant: all attendances for a subject
  r.get("/all", authenticate, authorize("assistant"), async (c) => {
    const subjectId = requireIntQuery(c, "subjectId");
    if (subjectId === null) return c.res;

    const result = await attendanceService.getAllBySubject(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /stats?subjectId=N
  r.get("/stats", authenticate, authorize("assistant"), async (c) => {
    const subjectId = requireIntQuery(c, "subjectId");
    if (subjectId === null) return c.res;

    const result = await attendanceService.getStatsBySubject(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /student-stats?subjectId=N&page=1&limit=20&search=&sortKey=index&sortDir=asc&absenceThreshold=5
  r.get("/student-stats", authenticate, authorize("assistant"), async (c) => {
    const subjectId = requireIntQuery(c, "subjectId");
    if (subjectId === null) return c.res;

    const query = parsePageQuery(c.req.query("page"), c.req.query("limit"));
    const search = c.req.query("search")?.trim() || undefined;
    const sortKey = c.req.query("sortKey") || "index";
    const sortDir = c.req.query("sortDir") === "desc" ? "desc" : "asc";
    const absenceThreshold = parseInt(c.req.query("absenceThreshold") ?? "5", 10) || 5;

    const result = await attendanceService.getStudentStatsPaged(subjectId, query, search, sortKey, sortDir, absenceThreshold);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /matrix?subjectId=N
  r.get("/matrix", authenticate, authorize("assistant"), async (c) => {
    const subjectId = requireIntQuery(c, "subjectId");
    if (subjectId === null) return c.res;

    const result = await attendanceService.getMatrixBySubject(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // POST /manual — assistant: manually record a single attendance
  r.post("/manual", authenticate, authorize("assistant"), async (c) => {
    const body = await requireBody(c, "subjectId", "studentId", "sessionId");
    if (!body) return c.res;

    const result = await attendanceService.manualAdd(
      parseInt(String(body.subjectId)),
      parseInt(String(body.studentId)),
      parseInt(String(body.sessionId)),
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // POST /manual-bulk — assistant: bulk record attendances
  r.post("/manual-bulk", authenticate, authorize("assistant"), async (c) => {
    const body = await requireBody(c, "subjectId", "sessionId", "studentIds");
    if (!body) return c.res;

    const studentIds = body.studentIds;
    if (!Array.isArray(studentIds) || studentIds.length === 0)
      return sendError(c, "studentIds mora biti neprazan niz", 400);

    const subjectId = parseInt(String(body.subjectId));
    const sessionId = parseInt(String(body.sessionId));

    const results = await Promise.allSettled(
      studentIds.map((id: unknown) =>
        attendanceService.manualAdd(subjectId, parseInt(String(id)), sessionId),
      ),
    );

    const added = results
      .filter((r) => r.status === "fulfilled" && r.value.ok)
      .map((r) => (r as PromiseFulfilledResult<{ ok: true; value: unknown }>).value.value);

    const failed = results.length - added.length;
    return c.json(
      { added, failed, message: `Dodato ${added.length} prisustva${failed > 0 ? `, ${failed} neuspešno` : ""}` },
      201,
    );
  });

  // DELETE /:id?subjectId=N
  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const subjectId = requireIntQuery(c, "subjectId");
    if (subjectId === null) return c.res;

    const result = await attendanceService.manualDelete(intParam(c.req.param("id")), subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Prisustvo obrisano" });
  });

  return r;
}
