import { Hono } from "hono";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";
import { parseBody } from "@Presentation/middleware/validate";
import { intQuery } from "@Presentation/middleware/params";
import { ISessionBaseService } from "@Domain/services/session/ISessionBaseService";
import { SessionType } from "@Domain/types";
import { generateSessionSchema, invalidateSessionSchema } from "@Presentation/schemas/sessionSchemas";

export function createSessionRouter(sessionService: ISessionBaseService): Hono {
  const r = new Hono();
  const svc = sessionService;

  r.post("/rotate/:id", authenticate, authorize("assistant"), async (c) => {
    const sessionId = parseInt(c.req.param("id"));
    if (isNaN(sessionId)) return sendError(c, "Neispravan ID termina", 400);
    const result = await svc.rotateQR(c.get("user").sub, sessionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/generate", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, generateSessionSchema);
    if (!body) return c.res;
    const result = await svc.generateQR(
      c.get("user").sub,
      parseInt(String(body.subjectId)),
      parseInt(String(body.sessionNumber ?? 1)),
      (body.sessionType as SessionType) ?? "Računarske vežbe",
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/active", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getActiveBySubject(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/student", authenticate, authorize("student"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getSessionsForStudent(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value.map(s => ({
      id: s.id,
      sessionNumber: s.sessionNumber,
      sessionType: s.sessionType,
      isActive: s.isActive,
      createdAt: s.createdAt,
    })));
  });

  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const subjectId = intQuery(c.req.query("subjectId"));
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    const result = await svc.getAllBySubject(c.get("user").sub, subjectId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const sessionId = parseInt(c.req.param("id"));
    if (isNaN(sessionId)) return sendError(c, "Neispravan ID termina", 400);
    const result = await svc.deleteSession(c.get("user").sub, sessionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Termin je uspešno obrisan" });
  });

  r.post("/invalidate", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, invalidateSessionSchema);
    if (!body) return c.res;
    const result = await svc.deactivateSession(c.get("user").sub, parseInt(String(body.sessionId)));
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "QR kod je poništen. Sesija je deaktivirana, prisustva su sačuvana." });
  });

  return r;
}
