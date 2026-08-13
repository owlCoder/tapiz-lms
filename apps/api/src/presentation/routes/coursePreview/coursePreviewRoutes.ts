import { Hono } from "hono";
import type { ICoursePreviewService } from "../../../Domain/services/coursePreview/ICoursePreviewService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import {
  coursePreviewContractManifest,
  coursePreviewRunContract,
  coursePreviewViewersContract,
} from "../../contracts/coursePreview/coursePreviewContracts";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";

export function createCoursePreviewRouter(service: ICoursePreviewService): Hono {
  const router = new Hono();
  mountContractRouter(router, coursePreviewContractManifest, {
    coursePreviewViewers: async (c, { params }) => {
      const result = await service.listViewers(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, coursePreviewViewersContract, 200, result.value);
    },
    coursePreviewRun: async (c, { params, query }) => {
      const result = await service.preview(c.get("user").sub, params.subjectId, query);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, coursePreviewRunContract, 200, result.value);
    },
  });
  return router;
}
