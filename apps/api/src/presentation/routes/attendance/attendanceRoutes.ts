import { Hono } from "hono";
import { sendError, sendSuccess } from "../../middleware/errorHandler";
import { SuccessCode } from "../../../shared/successCode";
import { IAttendanceService } from "../../../Domain/services/attendance/IAttendanceService";
import { flushAll } from "../../../Infrastructure/cache/attendanceBuffer";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  allAttendanceContract,
  attendanceBySessionContract,
  attendanceSessionRosterContract,
  attendanceSessionBufferContract,
  attendanceContractManifest,
  attendanceMatrixContract,
  attendanceStatsContract,
  deleteAttendanceContract,
  manualAttendanceContract,
  myAttendanceContract,
  myAllAttendanceContract,
  myQrTokenContract,
  scanAttendanceContract,
  scanStudentContract,
  studentStatsContract,
  attendanceWeeklyTrendContract,
  attendanceHeatmapContract,
} from "../../contracts/attendance/attendanceContracts";
import { isCronAuthorized } from "../../middleware/cronAuth";

export function createAttendanceRouter(attendanceService: IAttendanceService): Hono {
  const r = new Hono();

  // POST /flush — protected external cron endpoint; requires CRON_SECRET bearer token.
  // Stays outside the contract pattern (same precedent as /knowledge/flush): no role/feature
  // auth, a dynamic env-backed secret compared via timingSafeEqual — doesn't fit any
  // ContractSecurity variant cleanly.
  r.post("/flush", async (c) => {
    if (!isCronAuthorized(c.req.header("authorization"))) {
      return c.json({ error: "Unauthorized" }, 401);
    }
    await flushAll();
    return c.json({ ok: true });
  });

  mountContractRouter(r, attendanceContractManifest, {
    // POST /scan — student scans QR code
    attendanceScan: async (c, { body }) => {
      const result = await attendanceService.scan(c.get("user").sub, {
        sessionId: body.sessionId,
        token: body.token,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scanAttendanceContract, 200, result.value);
    },

    // GET /my-qr-token — student: short-lived signed identity token for the personal "Moj QR" code
    attendanceMyQrToken: async (c) => {
      const user = c.get("user");
      const result = await attendanceService.issueStudentQr(user.sub, user.firstName, user.lastName);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myQrTokenContract, 200, result.value);
    },

    // POST /scan-student — assistant scans a student's personal QR to record attendance
    attendanceScanStudent: async (c, { body }) => {
      const result = await attendanceService.scanStudent(c.get("user").sub, {
        sessionId: body.sessionId,
        studentToken: body.studentToken,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scanStudentContract, 200, result.value);
    },

    // GET /my?subjectId=N — student's own attendance
    attendanceMy: async (c, { query }) => {
      const result = await attendanceService.getMyAttendance(c.get("user").sub, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myAttendanceContract, 200, result.value);
    },

    // GET /my-all — student: attendance summary across every enrolled subject
    attendanceMyAll: async (c) => {
      const result = await attendanceService.getMyAllAttendance(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myAllAttendanceContract, 200, { subjects: result.value });
    },

    attendanceSessionRoster: async (c, { params }) => {
      const result = await attendanceService.getSessionRoster(params.sessionId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceSessionRosterContract, 200, result.value);
    },

    attendanceSessionBuffer: async (c, { params }) => {
      const result = await attendanceService.getSessionBuffer(params.sessionId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceSessionBufferContract, 200, result.value);
    },

    // GET /by-session/:sessionId — assistant: all attendances for a specific session
    attendanceBySession: async (c, { params }) => {
      const result = await attendanceService.getBySession(params.sessionId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceBySessionContract, 200, result.value);
    },

    // GET /all?subjectId=N&page=1&limit=50 — assistant: paginated attendances for a subject
    attendanceAll: async (c, { query }) => {
      const result = await attendanceService.getAllBySubjectPaged(query.subjectId, c.get("user").sub, {
        page: query.page,
        limit: query.limit,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, allAttendanceContract, 200, result.value);
    },

    // GET /stats?subjectId=N
    attendanceStats: async (c, { query }) => {
      const result = await attendanceService.getStatsBySubject(query.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceStatsContract, 200, result.value);
    },

    // GET /student-stats?subjectId=N&page=1&limit=20&search=&sortKey=index&sortDir=asc&absenceThreshold=5
    attendanceStudentStats: async (c, { query }) => {
      const result = await attendanceService.getStudentStatsPaged(
        {
          subjectId: query.subjectId,
          query: { page: query.page, limit: query.limit },
          search: query.search,
          sortKey: query.sortKey,
          sortDir: query.sortDir,
          absenceThreshold: query.absenceThreshold,
          assistantId: c.get("user").sub,
        },
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentStatsContract, 200, result.value);
    },

    // GET /matrix?subjectId=N
    attendanceMatrix: async (c, { query }) => {
      const result = await attendanceService.getMatrixBySubject(query.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceMatrixContract, 200, result.value);
    },

    // GET /weekly-trend?subjectId=N
    attendanceWeeklyTrend: async (c, { query }) => {
      const result = await attendanceService.getWeeklyTrend(query.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceWeeklyTrendContract, 200, result.value);
    },

    // GET /heatmap?subjectId=N&minSessions=2 — assistant: attendance by weekday/hour bucket
    attendanceHeatmap: async (c, { query }) => {
      const result = await attendanceService.getHeatmap(query.subjectId, c.get("user").sub, query.minSessions);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, attendanceHeatmapContract, 200, result.value);
    },

    // POST /manual — assistant: manually record a single attendance
    attendanceManualAdd: async (c, { body }) => {
      const result = await attendanceService.manualAdd(
        body.subjectId,
        body.studentId,
        body.sessionId,
        c.get("user").sub,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // `result.value` is an `Attendance` class instance (`student: Student`, a class with no
      // index signature); the contract's response schema is intentionally `.loose()` to
      // byte-for-byte preserve the pre-existing passwordHash/totpSecret leak (see
      // attendanceResponses.ts), which makes its inferred type structurally incompatible with the
      // concrete `Attendance`/`Student` classes. Cast through `unknown` — `respond()` only uses
      // this for runtime shape validation, not compile-time narrowing, so no safety is lost.
      return respond(c, manualAttendanceContract, 201, result.value as unknown as Parameters<typeof respond<typeof manualAttendanceContract, 201>>[3]);
    },

    // POST /manual-bulk — assistant: bulk record attendances
    attendanceManualBulkAdd: async (c, { body }) => {
      const result = await attendanceService.manualBulkAdd(body.subjectId, body.studentIds, body.sessionId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);

      const { added, duplicates } = result.value;
      return sendSuccess(c, SuccessCode.ATTENDANCES_BULK_ADDED, {
        status: 201,
        params: { added: added.length, duplicates: duplicates.length },
        extra: { added, duplicates },
      });
    },

    // DELETE /:id?subjectId=N
    attendanceDelete: async (c, { params, query }) => {
      const result = await attendanceService.manualDelete(params.id, query.subjectId, c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deleteAttendanceContract, 200, { message: "Prisustvo obrisano" });
    },
  });

  return r;
}
