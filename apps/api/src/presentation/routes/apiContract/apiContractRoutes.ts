import { Hono } from "hono";
import type { IApiContractService } from "../../../Domain/services/apiContract/IApiContractService";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { apiContractVersionContractManifest, apiContractVersionListContract, apiContractVersionGetContract, apiContractVersionCreateContract, apiContractVersionPatchContract, apiContractChangeCreateContract, apiContractChangeListContract, apiSubscriptionContractManifest, apiSubscriptionListContract, apiSubscriptionUpsertContract } from "../../contracts/apiContract/apiContractContracts";
import { structuredError } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { JwtPayload } from "../../../Domain/types";

function scopeForUser(user: Pick<JwtPayload, "role" | "universityId" | "facultyId">, query: { universityId?: number; facultyId?: number }): { universityId?: number; facultyId?: number } {
  if (user.role === "faculty_manager") return { facultyId: user.facultyId ?? undefined };
  return { universityId: query.universityId, facultyId: query.facultyId };
}

export function createApiContractRouter(service: IApiContractService): Hono {
  const r = new Hono();
  mountContractRouter(r, apiContractVersionContractManifest, {
    apiContractVersionList: async (c) => { const result = await service.listVersions(); return result.ok ? respond(c, apiContractVersionListContract, 200, result.value.map(serializeVersion) as any) : sendError(c, result.error, result.statusCode); },
    apiContractVersionCreate: async (c, { body }) => { const user = c.get("user"); const result = await service.createVersion(user.sub, body); return result.ok ? respond(c, apiContractVersionCreateContract, 201, serializeVersion(result.value) as any) : sendError(c, result.error, result.statusCode); },
    apiContractVersionGet: async (c, { params }) => { const result = await service.getVersion(params.id); if (!result.ok) return sendError(c, result.error, result.statusCode); const changes = await service.listChanges(params.id); return changes.ok ? respond(c, apiContractVersionGetContract, 200, { ...serializeVersion(result.value), changes: changes.value.map(serializeChange) } as any) : sendError(c, changes.error, changes.statusCode); },
    apiContractVersionPatch: async (c, { params, body }) => { const result = await service.updateVersion(c.get("user").sub, params.id, body); return result.ok ? respond(c, apiContractVersionPatchContract, 200, serializeVersion(result.value) as any) : sendError(c, result.error, result.statusCode); },
    apiContractChangeCreate: async (c, { params, body }) => { const result = await service.addChange(c.get("user").sub, params.id, body); return result.ok ? respond(c, apiContractChangeCreateContract, 201, serializeChange(result.value) as any) : sendError(c, result.error, result.statusCode); },
    apiContractChangeList: async (c, { params }) => { const result = await service.listChanges(params.id); return result.ok ? respond(c, apiContractChangeListContract, 200, result.value.map(serializeChange) as any) : sendError(c, result.error, result.statusCode); },
  });
  return r;
}

export function createApiSubscriptionRouter(service: IApiContractService): Hono {
  const r = new Hono();
  mountContractRouter(r, apiSubscriptionContractManifest, {
    apiSubscriptionList: async (c, { query }) => {
      const user = c.get("user");
      if (user.role === "super_admin" && query.universityId === undefined && query.facultyId === undefined) return sendError(c, structuredError(MessageCode.DATA_QUALITY_SCOPE_INVALID), 400);
      const result = await service.listSubscriptions(scopeForUser(user, query));
      return result.ok ? respond(c, apiSubscriptionListContract, 200, result.value.map(serializeSubscription) as any) : sendError(c, result.error, result.statusCode);
    },
    apiSubscriptionUpsert: async (c, { query, body }) => {
      const user = c.get("user");
      const scope = scopeForUser(user, query);
      if (scope.universityId === undefined && scope.facultyId === undefined) return sendError(c, structuredError(MessageCode.DATA_QUALITY_SCOPE_INVALID), 400);
      const result = await service.upsertSubscription(user.sub, scope, body, user.role);
      return result.ok ? respond(c, apiSubscriptionUpsertContract, 200, serializeSubscription(result.value) as any) : sendError(c, result.error, result.statusCode);
    },
  });
  return r;
}

function serializeVersion(v: { id: number; slug: string; version: string; status: string; releaseAt: Date; deprecationAt: Date | null; sunsetAt: Date | null; migrationUrl: string | null; notes: string | null; createdAt: Date; updatedAt: Date }) { return { ...v, releaseAt: v.releaseAt.toISOString(), deprecationAt: v.deprecationAt?.toISOString() ?? null, sunsetAt: v.sunsetAt?.toISOString() ?? null, createdAt: v.createdAt.toISOString(), updatedAt: v.updatedAt.toISOString() }; }
function serializeChange(v: { id: number; versionId: number; path: string; field: string | null; changeType: string; breaking: boolean; summary: string; migrationNotes: string | null; createdAt: Date }) { return { ...v, createdAt: v.createdAt.toISOString() }; }
function serializeSubscription(v: { id: number; apiKeyId: number; apiKeyName: string; keyPrefix: string; channel: string; active: boolean; createdAt: Date; updatedAt: Date }) { return { ...v, createdAt: v.createdAt.toISOString(), updatedAt: v.updatedAt.toISOString() }; }
