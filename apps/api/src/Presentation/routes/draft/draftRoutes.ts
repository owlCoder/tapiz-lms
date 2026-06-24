import { Hono } from "hono";
import type { IDraftService } from "../../../Domain/services/draft/IDraftService";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import {
  deleteDraftContract,
  draftContractManifest,
  getDraftContract,
  listDraftsContract,
  saveDraftContract,
} from "../../contracts/draft/draftContracts";

const VALID_ENTITY_TYPES = ["post", "material", "form"] as const;
type EntityType = (typeof VALID_ENTITY_TYPES)[number];

function isValidEntityType(v: string): v is EntityType {
  return (VALID_ENTITY_TYPES as readonly string[]).includes(v);
}

export function createDraftRouter(draftService: IDraftService): Hono {
  const r = new Hono();

  mountContractRouter(r, draftContractManifest, {
    draftList: async (c) => {
      const result = await draftService.list(c.get("user").sub);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, listDraftsContract, 200, result.value);
    },

    draftSave: async (c, { body }) => {
      const entityId = body.entityId != null && body.entityId > 0 ? body.entityId : null;
      const result = await draftService.save(
        c.get("user").sub,
        body.entityType,
        entityId,
        body.subjectId ?? null,
        body.content,
      );
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, saveDraftContract, 200, result.value);
    },

    draftGet: async (c, { params, query }) => {
      const { entityType } = params;
      if (!isValidEntityType(entityType)) return sendError(c, structuredError(MessageCode.UNKNOWN_ENTITY_TYPE), 400);
      const resolvedId = query.entityId > 0 ? query.entityId : null;
      const result = await draftService.get(c.get("user").sub, entityType, resolvedId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, getDraftContract, 200, result.value);
    },

    draftDelete: async (c, { params, query }) => {
      const { entityType } = params;
      if (!isValidEntityType(entityType)) return sendError(c, structuredError(MessageCode.UNKNOWN_ENTITY_TYPE), 400);
      const resolvedId = query.entityId > 0 ? query.entityId : null;
      const result = await draftService.delete(c.get("user").sub, entityType, resolvedId);
      if (!result.ok) return sendError(c, result.error, result.statusCode);
      return respond(c, deleteDraftContract, 200, { message: "Nacrt obrisan" });
    },
  });

  return r;
}
