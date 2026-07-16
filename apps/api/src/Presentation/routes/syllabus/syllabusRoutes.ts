import { Hono } from "hono";
import type { ISyllabusService } from "../../../Domain/services/syllabus/ISyllabusService";
import { sendError } from "../../middleware/errorHandler";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  syllabusContractManifest,
  syllabusCreateContract,
  syllabusDeleteContract,
  syllabusListContract,
  syllabusUpdateContract,
} from "../../contracts/syllabus/syllabusContracts";
import { respond } from "../../contracts/respond";

export function createSyllabusRouter(syllabusService: ISyllabusService): Hono {
  const r = new Hono();

  mountContractRouter(r, syllabusContractManifest, {
    syllabusList: async (c, { params }) => {
      const user = c.get("user");
      const result = await syllabusService.listForSubject(user.sub, user.role, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, syllabusListContract, 200, result.value);
    },

    syllabusCreate: async (c, { params, body }) => {
      const result = await syllabusService.create(c.get("user").sub, params.subjectId, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, syllabusCreateContract, 201, result.value);
    },

    syllabusUpdate: async (c, { params, body }) => {
      const result = await syllabusService.update(c.get("user").sub, params.id, body);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, syllabusUpdateContract, 200, result.value);
    },

    syllabusDelete: async (c, { params }) => {
      const result = await syllabusService.delete(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, syllabusDeleteContract, 200, { ok: true });
    },
  });

  return r;
}
