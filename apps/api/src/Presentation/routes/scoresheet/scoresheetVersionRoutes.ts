import { Hono } from "hono";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseParams, parseQuery } from "../../middleware/validate";
import { IScoresheetVersionService } from "../../../Domain/services/scoresheet/version/IScoresheetVersionService";
import {
  createScoresheetVersionBodySchema, scoresheetVersionIdParamSchema, scoresheetVersionQuerySchema,
} from "../../schemas/scoresheet/scoresheetVersionSchemas";

export function createSheetVersionRouter(versionService: IScoresheetVersionService): Hono {
  const r = new Hono();

  // POST / – create a new version snapshot
  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, createScoresheetVersionBodySchema);

    const assistantId = c.get("user").sub;
    const result = await versionService.createVersion({
      sheetId: body.sheetId,
      assistantId,
      label: body.label,
      snapshot: body.snapshot,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // GET /?sheetId=N – list all versions of a sheet (newest first)
  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const { sheetId } = parseQuery(c, scoresheetVersionQuerySchema);
    const result = await versionService.getVersionsBySheet(sheetId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /:id – get a single version by ID
  r.get("/:id", authenticate, authorize("assistant"), async (c) => {
    const { id: versionId } = parseParams(c, scoresheetVersionIdParamSchema);
    const result = await versionService.getVersionById(versionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (result.value === null) {
      return sendError(c, structuredError(MessageCode.VERSION_NOT_FOUND), 404);
    }
    return c.json(result.value);
  });

  return r;
}
