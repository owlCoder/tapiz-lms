import { Hono } from "hono";
import type { MediaLibraryService } from "../../../Application/services/media/MediaLibraryService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import {
  mediaLibraryContractManifest,
  mediaLibraryDeleteContract,
  mediaLibraryListContract,
} from "../../contracts/media/mediaLibraryContracts";

export function createMediaLibraryRouter(service: MediaLibraryService): Hono {
  const router = new Hono();

  mountContractRouter(router, mediaLibraryContractManifest, {
    mediaLibraryList: async (c, { params }) => {
      const result = await service.listImages(c.get("user").sub, params.subjectId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, mediaLibraryListContract, 200, result.value);
    },
    mediaLibraryDelete: async (c, { params }) => {
      const result = await service.deleteImage(c.get("user").sub, params.subjectId, params.fileId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, mediaLibraryDeleteContract, 200, { ok: true });
    },
  });

  return router;
}
