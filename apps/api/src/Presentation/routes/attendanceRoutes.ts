import { Hono } from "hono";
import type { IAttendanceService } from "../../Domain/services/IAttendanceService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, intQuery } from "../middleware/params";

export function createAttendanceRouter(attendanceService: IAttendanceService): Hono {
  const r = new Hono();
  const svc = attendanceService;

  r.post("/scan", authenticate, authorize("student"), async (c) => {
    const { sessionId, token } = await c.req.json();
    if (!sessionId || !token) return sendError(c, "Neispravan QR kod", 400);
    const result = await svc.scan(c.get("user").sub, { sessionId: parseInt(sessionId), token });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/my", authenticate, authorize("student"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getMyAttendance(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/all", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getAllBySubject(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/stats", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getStatsBySubject(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/matrix", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getMatrixBySubject(subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/manual", authenticate, authorize("assistant"), async (c) => {
    const { subjectId, studentId, sessionId } = await c.req.json();
    if (!subjectId || !studentId || !sessionId)
      return sendError(c, "subjectId, studentId i sessionId su obavezni", 400);
    const result = await svc.manualAdd(parseInt(subjectId), parseInt(studentId), parseInt(sessionId));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.post("/manual-bulk", authenticate, authorize("assistant"), async (c) => {
    const { subjectId, studentIds, sessionId } = await c.req.json();
    if (!subjectId || !sessionId || !Array.isArray(studentIds) || studentIds.length === 0)
      return sendError(c, "subjectId, sessionId i studentIds (niz) su obavezni", 400);
    const results = await Promise.allSettled(
      studentIds.map((id: number) => svc.manualAdd(parseInt(subjectId), id, parseInt(sessionId)))
    );
    const added = results
      .filter(r => r.status === "fulfilled" && (r as PromiseFulfilledResult<any>).value.ok)
      .map(r => (r as PromiseFulfilledResult<any>).value.value);
    const failed = results.length - added.length;
    return c.json({ added, failed, message: `Dodato ${added.length} prisustva${failed > 0 ? `, ${failed} neuspešno` : ""}` }, 201);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.manualDelete(intParam(c.req.param("id")), subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Prisustvo obrisano" });
  });

  return r;
}
