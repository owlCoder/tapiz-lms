import { Hono } from "hono";
import { ISessionBaseService } from "../../../Domain/services/session/ISessionBaseService";
import { SessionType } from "../../../Domain/types";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  activeSessionsContract,
  deleteSessionContract,
  generateSessionContract,
  invalidateSessionContract,
  rotateSessionContract,
  sessionContractManifest,
  sessionListContract,
  studentSessionsContract,
} from "../../contracts/session/sessionContracts";

export function createSessionRouter(sessionService: ISessionBaseService): Hono {
  const r = new Hono();
  const svc = sessionService;

  mountContractRouter(r, sessionContractManifest, {
    sessionRotate: async (c, { params }) => {
      const result = await svc.rotateQR(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, rotateSessionContract, 200, result.value);
    },

    sessionGenerate: async (c, { body }) => {
      const result = await svc.generateQR(
        c.get("user").sub,
        parseInt(String(body.subjectId)),
        parseInt(String(body.sessionNumber ?? 1)),
        (body.sessionType as SessionType) ?? "Računarske vežbe",
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, generateSessionContract, 200, result.value);
    },

    sessionActive: async (c, { query }) => {
      const result = await svc.getActiveBySubject(c.get("user").sub, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, activeSessionsContract, 200, result.value);
    },

    sessionStudent: async (c, { query }) => {
      const result = await svc.getSessionsForStudent(c.get("user").sub, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, studentSessionsContract, 200, result.value.map(s => ({
        id: s.id,
        sessionNumber: s.sessionNumber,
        sessionType: s.sessionType,
        isActive: s.isActive,
        createdAt: s.createdAt,
        assistant: { id: s.assistant.id, firstName: s.assistant.firstName, lastName: s.assistant.lastName },
      })));
    },

    sessionList: async (c, { query }) => {
      const result = await svc.getAllBySubject(c.get("user").sub, query.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, sessionListContract, 200, result.value);
    },

    sessionDelete: async (c, { params }) => {
      const result = await svc.deleteSession(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deleteSessionContract, 200, { message: "Termin je uspešno obrisan" });
    },

    sessionInvalidate: async (c, { body }) => {
      const result = await svc.deactivateSession(c.get("user").sub, parseInt(String(body.sessionId)));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, invalidateSessionContract, 200, { message: "QR kod je poništen. Sesija je deaktivirana, prisustva su sačuvana." });
    },
  });

  return r;
}
