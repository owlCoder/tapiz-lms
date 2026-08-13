import { Hono } from "hono";
import type { IActivityLogService } from "../../../Domain/services/activityLog/IActivityLogService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { activityLogContractManifest, facultyActivityLogContract, myActivityLogContract } from "../../contracts/activityLog/activityLogContracts";

export function createActivityLogRouter(service: IActivityLogService): Hono {
  const r = new Hono();

  mountContractRouter(r, activityLogContractManifest, {
    activityLogMy: async (c, parsed) => {
      const { days, page, limit } = parsed.query;
      const result = await service.getByAssistant(c.get("user").sub, days, { page, limit });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, myActivityLogContract, 200, result.value);
    },

    activityLogFaculty: async (c, parsed) => {
      const user = c.get("user");
      const facultyId = user.facultyId;
      if (!facultyId) return sendError(c, structuredError(MessageCode.NO_FACULTY_ASSIGNED), 400);
      const { days, page, limit } = parsed.query;
      const result = await service.getByFaculty(facultyId, days, { page, limit });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, facultyActivityLogContract, 200, result.value);
    },
  });

  return r;
}
