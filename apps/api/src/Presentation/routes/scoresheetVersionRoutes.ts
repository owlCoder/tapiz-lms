import { Hono } from "hono";
import { authenticate, authorize } from "@Presentation/middleware/auth";
import { sendError } from "@Presentation/middleware/errorHandler";
import { intParam, requireBody, requireIntQuery } from "@Presentation/middleware/params";
import { IScoresheetVersionService } from "@Domain/services/scoresheet/version/IScoresheetVersionService";

export function createSheetVersionRouter(versionService: IScoresheetVersionService): Hono {
  const r = new Hono();

  // POST / – create a new version snapshot
  r.post("/", authenticate, authorize("assistant"), async (c) => {
    const body = await requireBody(c, "sheetId", "label", "snapshot");
    if (!body) return c.res;

    if (typeof body.snapshot !== "object" || body.snapshot === null || Array.isArray(body.snapshot)) {
      return sendError(c, "snapshot mora biti važeći JSON objekat", 400);
    }

    const assistantId = c.get("user").sub;
    const result = await versionService.createVersion({
      sheetId: parseInt(String(body.sheetId)),
      assistantId,
      label: String(body.label),
      snapshot: body.snapshot as object,
    });
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  // GET /?sheetId=N – list all versions of a sheet (newest first)
  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const sheetId = requireIntQuery(c, "sheetId");
    if (sheetId === null) return c.res;

    const result = await versionService.getVersionsBySheet(sheetId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // GET /:id – get a single version by ID
  r.get("/:id", authenticate, authorize("assistant"), async (c) => {
    const versionId = intParam(c.req.param("id"));
    if (versionId === null) {
      return sendError(c, "ID verzije mora biti broj", 400);
    }

    const result = await versionService.getVersionById(versionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    if (result.value === null) {
      return sendError(c, "Verzija nije pronađena", 404);
    }
    return c.json(result.value);
  });

  return r;
}