import { Hono } from "hono";
import type { IMaterialPublicTokenService } from "../../../Domain/services/material/IMaterialPublicTokenService";
import { sendError } from "../../middleware/errorHandler";
import { parseParams } from "../../middleware/validate";
import { attachmentIdParamSchema, materialPublicTokenParamSchema } from "../../schemas/materialSchemas";
import type { z } from "zod";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { publicMaterialContractManifest, publicMaterialGetContract } from "../../contracts/material/materialContracts";
import type { publicMaterialSchema } from "../../contracts/material/materialResponses";

export function createPublicMaterialRouter(tokenService: IMaterialPublicTokenService): Hono {
  const r = new Hono();

  mountContractRouter(r, publicMaterialContractManifest, {
    publicMaterialGet: async (c, { params }) => {
      const result = await tokenService.getPublicMaterial(params.token);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      // `PublicMaterialDto`'s declared type omits `downloadUrl`, but
      // `MaterialPublicTokenService.getPublicMaterial` always attaches it per-attachment at
      // runtime (see `Application/services/material/MaterialPublicTokenService.ts`) — a
      // pre-existing type/runtime gap in `IMaterialPublicTokenService`, not something this
      // route-contract prep pass should widen the Domain interface to fix. Cast narrows the
      // mismatch at the one call site instead; `respond()` validates the real shape regardless.
      return respond(c, publicMaterialGetContract, 200, result.value as unknown as z.infer<typeof publicMaterialSchema>);
    },
  });

  // BLOCKED from contract migration — streams raw attachment bytes with caller-controlled
  // `Content-Disposition`/`Content-Length` headers computed from the storage provider's
  // `DownloadResult` (not a fixed `contentType` like `billingPdfContract`'s PDF download).
  // The `{ binary: true, contentType }` descriptor only manages a single static `Content-Type`
  // (see `respond.ts`); it doesn't model per-request `Content-Disposition`/`Content-Length`/
  // `Cache-Control`, so forcing this through it would either drop those headers or require
  // widening the binary descriptor (out of scope for a behavior-preserving prep pass). Left on
  // the legacy Hono router, 1:1 behavior-preserved.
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
