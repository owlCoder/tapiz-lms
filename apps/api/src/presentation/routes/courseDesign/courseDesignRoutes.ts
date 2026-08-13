import { Hono } from "hono";
import type { ICourseDesignService } from "../../../Domain/services/courseDesign/ICourseDesignService";
import type { SaveCourseDesignDraftDto } from "../../../Domain/dto/courseDesign/CourseDesignDto";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { courseDesignContractManifest, courseDesignDiscardDraftContract, courseDesignGetContract, courseDesignPublishContract, courseDesignSaveDraftContract } from "../../contracts/courseDesign/courseDesignContracts";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";

export function createCourseDesignRouter(service: ICourseDesignService): Hono {
  const router = new Hono();
  mountContractRouter(router, courseDesignContractManifest, {
    courseDesignGet: async (c, { params }) => {
      const result = await service.getWorkspace(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, courseDesignGetContract, 200, result.value);
    },
    courseDesignSaveDraft: async (c, { params, body }) => {
      const result = await service.saveDraft(c.get("user").sub, params.subjectId, body as SaveCourseDesignDraftDto);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, courseDesignSaveDraftContract, 200, result.value);
    },
    courseDesignDiscardDraft: async (c, { params }) => {
      const result = await service.discardDraft(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, courseDesignDiscardDraftContract, 200, result.value);
    },
    courseDesignPublish: async (c, { params }) => {
      const result = await service.publish(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, courseDesignPublishContract, 200, result.value);
    },
  });
  return router;
}
