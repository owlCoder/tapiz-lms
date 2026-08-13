import { Hono } from "hono";
import type { IMaterialPublicTokenService } from "../../../Domain/services/material/IMaterialPublicTokenService";
import { sendError } from "../../middleware/errorHandler";
import type { z } from "zod";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  publicMaterialContractManifest,
  publicMaterialDownloadContract,
  publicMaterialGetContract,
} from "../../contracts/material/materialContracts";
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

    publicMaterialDownload: async (c, { params }) => {
      const ifNoneMatch = c.req.header("if-none-match");
      const result = await tokenService.downloadPublicAttachment(params.token, params.attachmentId, ifNoneMatch);
      if (!result.ok) return sendError(c, result.error, result.statusCode);

      // Conditional hit: storage confirmed the browser's cached copy is current
      // without transferring (or paying for) a single byte from R2.
      if (result.value.notModified) {
        if (result.value.etag) c.header("ETag", result.value.etag);
        c.header("Cache-Control", "private, max-age=3600");
        return respond(c, publicMaterialDownloadContract, 304, undefined);
      }

      const body = result.value.body.buffer.slice(
        result.value.body.byteOffset,
        result.value.body.byteOffset + result.value.body.byteLength,
      ) as ArrayBuffer;

      return respond(c, publicMaterialDownloadContract, 200, {
        body,
        contentType: result.value.contentType ?? undefined,
        contentDisposition: result.value.contentDisposition ?? undefined,
        contentLength: result.value.contentLength ?? undefined,
        cacheControl: "private, max-age=3600",
        etag: result.value.etag ?? undefined,
      });
    },
  });

  return r;
}
