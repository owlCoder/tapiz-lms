import { Hono } from "hono";
import type { IMaterialPublicTokenService } from "../../../Domain/services/material/IMaterialPublicTokenService";
import { sendError } from "../../middleware/errorHandler";
import { parseParams } from "../../middleware/validate";
import { materialPublicTokenParamSchema } from "../../schemas/materialSchemas";

export function createPublicMaterialRouter(tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  r.get("/:token", async (c) => {
    const { token } = parseParams(c, materialPublicTokenParamSchema);
    const result = await tokenService.getPublicMaterial(token);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  return r;
}
