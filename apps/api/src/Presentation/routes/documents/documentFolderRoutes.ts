import { Hono } from "hono";
import type { IDocumentFolderService } from "../../../Domain/services/documents/IDocumentFolderService";
import { authenticate, authorize } from "../../middleware/auth";
import { requireFeature } from "../../middleware/planGuard";
import { sendError } from "../../middleware/errorHandler";
import { parseBody, parseParams } from "../../middleware/validate";
import {
  createFolderSchema,
  folderIdParamSchema,
  folderShareParamSchema,
  moveFolderSchema,
  shareFolderSchema,
  updateFolderSchema,
} from "../../schemas/documentSchemas";

export function createDocumentFolderRouter(folderService: IDocumentFolderService): Hono {
  const r = new Hono();

  r.use("*", authenticate, authorize("assistant"), requireFeature("documents"));

  r.post("/", async (c) => {
    const body = await parseBody(c, createFolderSchema);
    const result = await folderService.create(c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value, 201);
  });

  r.patch("/:id", async (c) => {
    const { id } = parseParams(c, folderIdParamSchema);
    const body = await parseBody(c, updateFolderSchema);
    const result = await folderService.update(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.post("/:id/move", async (c) => {
    const { id } = parseParams(c, folderIdParamSchema);
    const body = await parseBody(c, moveFolderSchema);
    const result = await folderService.move(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json(result.value);
  });

  r.delete("/:id", async (c) => {
    const { id } = parseParams(c, folderIdParamSchema);
    const result = await folderService.delete(id, c.get("user").sub);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  r.post("/:id/shares", async (c) => {
    const { id } = parseParams(c, folderIdParamSchema);
    const body = await parseBody(c, shareFolderSchema);
    const result = await folderService.share(id, c.get("user").sub, body);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true }, 201);
  });

  r.delete("/:id/shares/:assistantId", async (c) => {
    const { id, assistantId } = parseParams(c, folderShareParamSchema);
    const result = await folderService.unshare(id, c.get("user").sub, assistantId);
    if (!result.ok) return sendError(c, result.error, result.statusCode);
    return c.json({ ok: true });
  });

  return r;
}
