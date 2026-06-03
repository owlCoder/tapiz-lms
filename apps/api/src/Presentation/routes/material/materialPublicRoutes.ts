import { Hono } from "hono";
import type { IMaterialPublicTokenService } from "../../../Domain/services/material/IMaterialPublicTokenService";
import { sendError } from "../../middleware/errorHandler";
import { parseParams } from "../../middleware/validate";
import { attachmentIdParamSchema, materialPublicTokenParamSchema } from "../../schemas/materialSchemas";

export function createPublicMaterialRouter(tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  r.get("/:token", async (c) => {
    const { token } = parseParams(c, materialPublicTokenParamSchema);
    const result = await tokenService.getPublicMaterial(token);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.get("/:token/attachments/:attachmentId/download", async (c) => {
    const { token, attachmentId } = parseParams(c, materialPublicTokenParamSchema.merge(attachmentIdParamSchema));
    const result = await tokenService.downloadPublicAttachment(token, attachmentId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);

    const headers = new Headers();
    headers.set("Content-Type", result.value.contentType ?? "application/octet-stream");
    if (result.value.contentDisposition) headers.set("Content-Disposition", result.value.contentDisposition);
    if (result.value.contentLength) headers.set("Content-Length", result.value.contentLength);
    headers.set("Cache-Control", "private, max-age=300");
    const body = result.value.body.buffer.slice(
      result.value.body.byteOffset,
      result.value.body.byteOffset + result.value.body.byteLength,
    ) as ArrayBuffer;

    return new Response(body, {
      status: 200,
      headers,
    });
  });

  return r;
}
