import { Hono } from "hono";
import type { IDraftService } from "../../../Domain/services/draft/IDraftService";
import { authenticate, authorize } from "../../middleware/auth";
import { sendError } from "../../middleware/errorHandler";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { parseBody, parseQuery } from "../../middleware/validate";
import { saveDraftBodySchema, entityIdQuerySchema } from "../../schemas/draftSchemas";

const VALID_ENTITY_TYPES = ["post", "material", "form"] as const;
type EntityType = (typeof VALID_ENTITY_TYPES)[number];

function isValidEntityType(v: string): v is EntityType {
  return (VALID_ENTITY_TYPES as readonly string[]).includes(v);
}

export function createDraftRouter(draftService: IDraftService): Hono {
  const r = new Hono();

  // List all drafts for the authenticated assistant
  r.get("/", authenticate, authorize("assistant"), async (c) => {
    const result = await draftService.list(c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Save / update a draft
  r.put("/", authenticate, authorize("assistant"), async (c) => {
    const body = await parseBody(c, saveDraftBodySchema);
    const entityId = body.entityId != null && body.entityId > 0 ? body.entityId : null;
    const result = await draftService.save(
      c.get("user").sub,
      body.entityType,
      entityId,
      body.subjectId ?? null,
      body.content,
    );
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 200);
  });

  // Get draft for a specific entity type (+ optional entityId query param)
  r.get("/:entityType", authenticate, authorize("assistant"), async (c) => {
    const entityType = c.req.param("entityType");
    if (!isValidEntityType(entityType)) return sendError(c, structuredError(MessageCode.UNKNOWN_ENTITY_TYPE), 400);
    const { entityId } = parseQuery(c, entityIdQuerySchema);
    const resolvedId = entityId > 0 ? entityId : null;
    const result = await draftService.get(c.get("user").sub, entityType, resolvedId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  // Delete a draft
  r.delete("/:entityType", authenticate, authorize("assistant"), async (c) => {
    const entityType = c.req.param("entityType");
    if (!isValidEntityType(entityType)) return sendError(c, structuredError(MessageCode.UNKNOWN_ENTITY_TYPE), 400);
    const { entityId } = parseQuery(c, entityIdQuerySchema);
    const resolvedId = entityId > 0 ? entityId : null;
    const result = await draftService.delete(c.get("user").sub, entityType, resolvedId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ message: "Nacrt obrisan" });
  });

  return r;
}
