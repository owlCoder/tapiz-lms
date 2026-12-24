import { Hono } from "hono";
import type { z } from "zod";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { IScoresheetVersionService } from "../../../Domain/services/scoresheet/version/IScoresheetVersionService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  scoresheetVersionContractManifest,
  scoresheetVersionCreateContract,
  scoresheetVersionGetContract,
  scoresheetVersionListContract,
} from "../../contracts/scoresheet/scoresheetVersionContracts";
import { sheetVersionListSchema, sheetVersionSchema } from "../../contracts/scoresheet/scoreSheetResponses";

export function createSheetVersionRouter(versionService: IScoresheetVersionService): Hono {
  const r = new Hono();

  mountContractRouter(r, scoresheetVersionContractManifest, {
    // POST / – create a new version snapshot
    scoresheetVersionCreate: async (c, { body }) => {
      const assistantId = c.get("user").sub;
      const result = await versionService.createVersion({
        sheetId: body.sheetId,
        assistantId,
        label: body.label,
        snapshot: body.snapshot,
      });
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoresheetVersionCreateContract, 201, result.value as unknown as z.infer<typeof sheetVersionSchema>);
    },

    // GET /?sheetId=N – list all versions of a sheet (newest first)
    scoresheetVersionList: async (c, { query }) => {
      const result = await versionService.getVersionsBySheet(c.get("user").sub, query.sheetId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, scoresheetVersionListContract, 200, result.value as unknown as z.infer<typeof sheetVersionListSchema>);
    },

    // GET /:id – get a single version by ID
    scoresheetVersionGet: async (c, { params }) => {
      const result = await versionService.getVersionById(c.get("user").sub, params.id);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      if (result.value === null) {
        return sendError(c, structuredError(MessageCode.VERSION_NOT_FOUND), 404);
      }
      return respond(c, scoresheetVersionGetContract, 200, result.value as unknown as z.infer<typeof sheetVersionSchema>);
    },
  });

  return r;
}
