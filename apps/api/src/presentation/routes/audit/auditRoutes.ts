import { Hono } from "hono";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { auditContractManifest, auditGetAllContract, auditGetForFacultyContract } from "../../contracts/audit/auditContracts";

export function createAuditRouter(auditService: IAuditService): Hono {
  const r = new Hono();

  mountContractRouter(r, auditContractManifest, {
    auditGetAll: async (c, { query }) => {
      const result = await auditService.getAll(query);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, auditGetAllContract, 200, result.value);
    },

    auditGetForFaculty: async (c, { query }) => {
      const user = c.get("user");
      if (!user.facultyId) return sendError(c, structuredError(MessageCode.ACCESS_DENIED), 403);
      const result = await auditService.getForFaculty(user.facultyId, query);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, auditGetForFacultyContract, 200, result.value);
    },
  });

  return r;
}
