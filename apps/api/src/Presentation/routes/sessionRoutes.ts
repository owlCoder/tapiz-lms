import { Hono } from "hono";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intQuery } from "../middleware/params";
import { ISessionBaseService } from "../../Domain/services/session/ISessionBaseService";
import { SessionType } from "../../Domain/types";

const VALID_SESSION_TYPES: SessionType[] = [
  "Predavanja",
  "Računarske vežbe",
  "Auditorne vežbe",
  "Laboratorijske vežbe",
  "Konsultacije",
];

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
    const { sessionNumber, subjectId, sessionType } = await c.req.json();
    if (!subjectId) return sendError(c, "subjectId je obavezan", 400);
    if (sessionType && !VALID_SESSION_TYPES.includes(sessionType as SessionType))
      return sendError(c, `Neispravan tip termina. Dozvoljeno: ${VALID_SESSION_TYPES.join(", ")}`, 400);
    const result = await svc.generateQR(
      c.get("user").sub,
      parseInt(subjectId),
      parseInt(sessionNumber),
      (sessionType as SessionType) ?? "Računarske vežbe",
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
    const { sessionId } = await c.req.json();
    if (!sessionId) return sendError(c, "sessionId je obavezan", 400);
    const parsedId = parseInt(sessionId);
    if (isNaN(parsedId)) return sendError(c, "Neispravan ID termina", 400);
    const result = await svc.deactivateSession(c.get("user").sub, parsedId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "QR kod je poništen. Sesija je deaktivirana, prisustva su sačuvana." });
  });

  return r;
}
