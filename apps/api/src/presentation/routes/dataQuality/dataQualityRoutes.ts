import { Hono } from "hono";
import { timingSafeEqual } from "node:crypto";
import type { IDataQualityService } from "../../../Domain/services/dataQuality/IDataQualityService";
import type { IDataQualityRemediationService } from "../../../Domain/services/dataQuality/IDataQualityRemediationService";
import type { DataQualityScope } from "../../../Domain/models/DataQuality";
import { mountContractRouter } from "../../contracts/mountContractRouter";
import { respond } from "../../contracts/respond";
import { sendError } from "../../middleware/errorHandler";
import { dataQualityContractManifest, dataQualityExceptionGetContract, dataQualityExceptionListContract, dataQualityExceptionPatchContract, dataQualityExceptionReopenContract, dataQualityRemediationApproveContract, dataQualityRemediationApplyContract, dataQualityRemediationCreateContract, dataQualityRemediationGetContract, dataQualityRemediationListContract, dataQualityRemediationOptionsContract, dataQualityRemediationRollbackContract, dataQualityRunListContract, dataQualityRunStartContract } from "../../contracts/dataQuality/dataQualityContracts";

export function createDataQualityRouter(service: IDataQualityService, remediationService: IDataQualityRemediationService): Hono {
  const r = new Hono();
  r.post("/remediations/process", async (c) => {
    const secret = process.env.CRON_SECRET;
    const provided = Buffer.from(c.req.header("authorization") ?? "");
    const expected = Buffer.from(`Bearer ${secret ?? ""}`);
    if (!secret || provided.length !== expected.length || !timingSafeEqual(provided, expected)) return c.json({ error: "Unauthorized" }, 401);
    const result = await remediationService.process(25);
    return result.ok ? c.json(result.value, 200) : sendError(c, result.error, result.statusCode);
  });
  mountContractRouter(r, dataQualityContractManifest, {
    dataQualityRunStart: async (c, { body }) => { const user = c.get("user"); const result = await service.run(user.sub, scopeFor(user, body), user.role); return result.ok ? respond(c, dataQualityRunStartContract, 200, serializeRun(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRunList: async (c, { query }) => { const result = await service.listRuns(scopeFor(c.get("user"), query), query.page, query.limit); return result.ok ? respond(c, dataQualityRunListContract, 200, serializePage(result.value, serializeRun) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionList: async (c, { query }) => { const result = await service.listExceptions(scopeFor(c.get("user"), query), query); return result.ok ? respond(c, dataQualityExceptionListContract, 200, serializePage(result.value, serializeException) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionGet: async (c, { params, query }) => { const result = await service.getException(scopeFor(c.get("user"), query), params.id); return result.ok ? respond(c, dataQualityExceptionGetContract, 200, serializeException(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionPatch: async (c, { params, query, body }) => { const user = c.get("user"); const result = await service.updateException(user.sub, scopeFor(user, query), params.id, body, user.role); return result.ok ? respond(c, dataQualityExceptionPatchContract, 200, serializeException(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityExceptionReopen: async (c, { params, query }) => { const user = c.get("user"); const result = await service.reopenException(user.sub, scopeFor(user, query), params.id, user.role); return result.ok ? respond(c, dataQualityExceptionReopenContract, 200, serializeException(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationOptions: async (c, { params, query }) => { const result = await remediationService.options(scopeFor(c.get("user"), query), params.id); return result.ok ? respond(c, dataQualityRemediationOptionsContract, 200, { exception: serializeException(result.value.exception), options: result.value.options.map(serializePreview) } as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationCreate: async (c, { body }) => { const user = c.get("user"); const result = await remediationService.preview(user.sub, user.role, { ...body, scope: scopeFor(user, body.scope) }); return result.ok ? respond(c, dataQualityRemediationCreateContract, 200, serializeDetails(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationList: async (c, { query }) => { const result = await remediationService.list(scopeFor(c.get("user"), query), query.page, query.limit); return result.ok ? respond(c, dataQualityRemediationListContract, 200, { ...result.value, data: result.value.data.map(serializeRemediationRun) } as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationGet: async (c, { params, query }) => { const result = await remediationService.get(scopeFor(c.get("user"), query), params.id); return result.ok ? respond(c, dataQualityRemediationGetContract, 200, serializeDetails(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationApprove: async (c, { params, query }) => { const user = c.get("user"); const result = await remediationService.approve(user.sub, user.role, scopeFor(user, query), params.id); return result.ok ? respond(c, dataQualityRemediationApproveContract, 200, serializeDetails(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationApply: async (c, { params, query }) => { const user = c.get("user"); const result = await remediationService.apply(user.sub, user.role, scopeFor(user, query), params.id); return result.ok ? respond(c, dataQualityRemediationApplyContract, 200, serializeDetails(result.value) as any) : sendError(c, result.error, result.statusCode); },
    dataQualityRemediationRollback: async (c, { params, query }) => { const user = c.get("user"); const result = await remediationService.rollback(user.sub, user.role, scopeFor(user, query), params.id); return result.ok ? respond(c, dataQualityRemediationRollbackContract, 200, serializeDetails(result.value) as any) : sendError(c, result.error, result.statusCode); },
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
function serializeRemediationRun(r: { id: number; universityId: number | null; facultyId: number | null; createdBy: number; approvedBy: number | null; actionCode: string; ruleVersion: string; status: string; itemCount: number; successCount: number; failureCount: number; idempotencyKey: string; createdAt: Date; approvedAt: Date | null; completedAt: Date | null; errorCode: string | null }) { return { ...r, createdAt: r.createdAt.toISOString(), approvedAt: r.approvedAt?.toISOString() ?? null, completedAt: r.completedAt?.toISOString() ?? null }; }
function serializeItem(i: { id: number; runId: number; exceptionId: number; actionCode: string; status: string; before: Record<string, unknown>; after: Record<string, unknown>; preconditionHash: string; appliedAt: Date | null; rolledBackAt: Date | null; errorCode: string | null; updatedAt: Date }) { return { ...i, appliedAt: i.appliedAt?.toISOString() ?? null, rolledBackAt: i.rolledBackAt?.toISOString() ?? null, updatedAt: i.updatedAt.toISOString() }; }
function serializePreview(p: { exception: Parameters<typeof serializeException>[0]; actionCode: string; ruleVersion: string; reversible: boolean; before: Record<string, unknown>; after: Record<string, unknown>; preconditionHash: string }) { return { ...p, exception: serializeException(p.exception) }; }
function serializeDetails(d: { run: Parameters<typeof serializeRemediationRun>[0]; items: Parameters<typeof serializeItem>[0][] }) { return { run: serializeRemediationRun(d.run), items: d.items.map(serializeItem) }; }
