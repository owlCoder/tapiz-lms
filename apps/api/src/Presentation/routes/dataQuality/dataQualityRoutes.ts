import { Hono } from "hono";
import type { IDataQualityService } from "../../../Domain/services/dataQuality/IDataQualityService";
import type { DataQualityScope } from "../../../Domain/models/DataQuality";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { dataQualityContractManifest, dataQualityExceptionGetContract, dataQualityExceptionListContract, dataQualityExceptionPatchContract, dataQualityExceptionReopenContract, dataQualityRunListContract, dataQualityRunStartContract } from "../../contracts/dataQuality/dataQualityContracts";

export function createDataQualityRouter(service: IDataQualityService): Hono {
  const r = new Hono();
  mountContractRouter(r, dataQualityContractManifest, {
    dataQualityRunStart: async (c, { body }) => { const user = c.get("user"); const result = await service.run(user.sub, scopeFor(user, body), user.role); return result.ok ? respond(c, dataQualityRunStartContract, 200, serializeRun(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRunList: async (c, { query }) => { const result = await service.listRuns(scopeFor(c.get("user"), query), query.page, query.limit); return result.ok ? respond(c, dataQualityRunListContract, 200, serializePage(result.value, serializeRun) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionList: async (c, { query }) => { const result = await service.listExceptions(scopeFor(c.get("user"), query), query); return result.ok ? respond(c, dataQualityExceptionListContract, 200, serializePage(result.value, serializeException) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionGet: async (c, { params, query }) => { const result = await service.getException(scopeFor(c.get("user"), query), params.id); return result.ok ? respond(c, dataQualityExceptionGetContract, 200, serializeException(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionPatch: async (c, { params, query, body }) => { const user = c.get("user"); const result = await service.updateException(user.sub, scopeFor(user, query), params.id, body, user.role); return result.ok ? respond(c, dataQualityExceptionPatchContract, 200, serializeException(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionReopen: async (c, { params, query }) => { const user = c.get("user"); const result = await service.reopenException(user.sub, scopeFor(user, query), params.id, user.role); return result.ok ? respond(c, dataQualityExceptionReopenContract, 200, serializeException(result.value) as any) : sendError(c, result.error, result.statusCode); },
  });
  return r;
}

function scopeFor(user: { role: string; universityId: number | null; facultyId: number | null }, requested: DataQualityScope): DataQualityScope {
  if (user.role === "faculty_manager") return { facultyId: user.facultyId ?? undefined };
  return requested;
}
function serializeRun(r: { id: number; universityId: number | null; facultyId: number | null; initiatedBy: number; status: string; startedAt: Date; finishedAt: Date | null; summary: unknown; errorCode: string | null }) { return { ...r, startedAt: r.startedAt.toISOString(), finishedAt: r.finishedAt?.toISOString() ?? null }; }
function serializeException(e: { id: number; runId: number; universityId: number | null; facultyId: number | null; checkCode: string; entityType: string; entityId: number | null; fingerprint: string; severity: string; details: Record<string, unknown>; status: string; assigneeId: number | null; resolutionNote: string | null; firstSeenAt: Date; lastSeenAt: Date; resolvedAt: Date | null; resolvedBy: number | null; createdAt: Date; updatedAt: Date }) { return { ...e, firstSeenAt: e.firstSeenAt.toISOString(), lastSeenAt: e.lastSeenAt.toISOString(), resolvedAt: e.resolvedAt?.toISOString() ?? null, createdAt: e.createdAt.toISOString(), updatedAt: e.updatedAt.toISOString() }; }
function serializePage<T, U>(page: { data: T[]; total: number; page: number; limit: number; totalPages: number }, mapper: (value: T) => U) { return { ...page, data: page.data.map(mapper) }; }
