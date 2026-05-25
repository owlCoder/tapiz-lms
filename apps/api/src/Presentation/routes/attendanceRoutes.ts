import { Hono } from "hono";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";
import { intParam, requireBody, requireIntQuery, parsePageQuery } from "@Presentation/middleware/params";
import { IAttendanceService } from "@Domain/services/attendance/IAttendanceService";

export function createAttendanceRouter(attendanceService: IAttendanceService): Hono {
  const r = new Hono();

  // POST /scan — student scans QR code
  r.post("/scan", authenticate, authorize("student"), async (c) => {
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
    const ids = studentIds.map((id: unknown) => parseInt(String(id)));

    const result = await attendanceService.manualBulkAdd(subjectId, ids, sessionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);

    const { added, duplicates } = result.value;
    return c.json(
      { added, duplicates, message: `Dodato ${added.length} prisustva${duplicates.length > 0 ? `, ${duplicates.length} već evidentirano` : ""}` },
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
