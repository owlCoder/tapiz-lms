import { Hono } from "hono";
import type { IScoresheetVersionService } from "../../Domain/services/scoresheet/version/IScoresheetVersionService";
import { authenticate, authorize } from "../middleware/auth";
import { sendError } from "../middleware/errorHandler";
import { intParam, requireBody, requireIntQuery } from "../middleware/params";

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

  // GET /latest?sheetId=N – get the most recent version
  r.get("/latest", authenticate, authorize("assistant"), async (c) => {
    const sheetId = requireIntQuery(c, "sheetId");
    if (sheetId === null) return c.res;

    const result = await versionService.getLatestVersion(sheetId);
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

  // DELETE /:id – delete a specific version
  r.delete("/:id", authenticate, authorize("assistant"), async (c) => {
    const versionId = intParam(c.req.param("id"));
    if (versionId === null) {
      return sendError(c, "ID verzije mora biti broj", 400);
    }

    const result = await versionService.deleteVersion(versionId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Verzija obrisana" });
  });

  // POST /enforce-limit?sheetId=N&maxVersions=N
  r.post("/enforce-limit", authenticate, authorize("assistant"), async (c) => {
    const sheetId = requireIntQuery(c, "sheetId");
    if (sheetId === null) return c.res;
    const maxVersions = requireIntQuery(c, "maxVersions");
    if (maxVersions === null) return c.res;

    const result = await versionService.enforceVersionLimit(sheetId, maxVersions);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: `Ograničenje primenjeno: zadržano do ${maxVersions} verzija` });
  });

  return r;
}