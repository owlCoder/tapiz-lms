import { Hono } from "hono";
import type { ICourseHealthService } from "../../../Domain/services/courseHealth/ICourseHealthService";
import { courseHealthContractManifest, courseHealthSubjectContract } from "../../contracts/courseHealth/courseHealthContracts";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";

export function createCourseHealthRouter(service: ICourseHealthService): Hono {
  const router = new Hono();
  mountContractRouter(router, courseHealthContractManifest, {
    courseHealthSubject: async (c, parsed) => {
      const result = await service.getSubjectHealth(parsed.params.subjectId, c.get("user").sub, c.get("tenant"));
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, courseHealthSubjectContract, 200, result.value);
    },
  });
  return router;
}
