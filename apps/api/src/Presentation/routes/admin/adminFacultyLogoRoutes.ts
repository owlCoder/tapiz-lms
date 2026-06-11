import { Hono } from "hono";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import type { IInstitutionService } from "../../../Domain/services/institution/IInstitutionService";
import { idParamSchema, uploadFacultyLogoSchema } from "../../schemas/admin/adminSchemas";

export function createAdminFacultyLogoRouter(institutionService: IInstitutionService): Hono {
  const r = new Hono();

  r.post("/faculties/:id/logo", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const body = await parseBody(c, uploadFacultyLogoSchema);
    const result = await institutionService.uploadFacultyLogo(id, body.logoBase64);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/faculties/:id/logo", async (c) => {
    const { id } = parseParams(c, idParamSchema);
    const result = await institutionService.deleteFacultyLogo(id);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
