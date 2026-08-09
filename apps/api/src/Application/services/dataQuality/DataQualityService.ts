import { createHash } from "node:crypto";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IDataQualityRepository } from "../../../Domain/repositories/dataQuality/IDataQualityRepository";
import type { IDataQualityService, DataQualityExceptionPatch } from "../../../Domain/services/dataQuality/IDataQualityService";
import type { DataQualityException, DataQualityExceptionFilters, DataQualityRun, DataQualityScope } from "../../../Domain/models/DataQuality";
import type { PageResult } from "../../../shared/pagination";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { canTransitionException } from "./dataQualityRules";
import { runInBackground } from "../../../Infrastructure/background/backgroundTask";

function validScope(scope: DataQualityScope): boolean { return (scope.universityId !== undefined) !== (scope.facultyId !== undefined); }
export function dataQualityFingerprint(scope: DataQualityScope, checkCode: string, entityType: string, entityId: number | null, key: string): string {
  return createHash("sha256").update(JSON.stringify([scope.universityId ?? null, scope.facultyId ?? null, checkCode, entityType, entityId, key])).digest("hex");
}
function summary(findings: Array<{ severity: DataQualityException["severity"] }>): DataQualityRun["summary"] {
  const result = { total: findings.length, critical: 0, high: 0, medium: 0, low: 0 };
  for (const finding of findings) result[finding.severity] += 1;
  return result;
}

export class DataQualityService implements IDataQualityService {
  constructor(private readonly repo: IDataQualityRepository, private readonly audit: IAuditService) {}

  async run(actorId: number, scope: DataQualityScope, actorRole = "faculty_manager"): Promise<Result<DataQualityRun>> {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    const started = await this.repo.getOrCreateRun(actorId, scope);
    if (!started.ok) return started;
    if (!started.value.created) return Ok(started.value.run);
    const run = started.value.run;
    await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "data_quality_run_started", entityType: "data_quality_run", entityId: run.id });
    runInBackground(`data-quality-run-${run.id}`, this.executeRun(run.id, scope));
    return Ok(run);
  }

  private async executeRun(runId: number, scope: DataQualityScope): Promise<void> {
    const scanned = await this.repo.scan(scope);
    if (!scanned.ok) {
      await this.repo.finishRun(runId, "failed", { total: 0, critical: 0, high: 0, medium: 0, low: 0 }, "DATA_QUALITY_SCAN_FAILED");
      return;
    }
    const findings = scanned.value.map((finding) => ({ ...finding, fingerprint: dataQualityFingerprint(scope, finding.checkCode, finding.entityType, finding.entityId, (finding as { fingerprintKey?: string }).fingerprintKey ?? "") }));
    const done = await this.repo.persistRunResult(runId, scope, findings, summary(findings));
    if (!done.ok) {
      await this.repo.finishRun(runId, "failed", { total: 0, critical: 0, high: 0, medium: 0, low: 0 }, "DATA_QUALITY_SCAN_FAILED");
    }
  }

  listRuns(scope: DataQualityScope, page: number, limit: number): Promise<Result<PageResult<DataQualityRun>>> {
    return validScope(scope) ? this.repo.listRuns(scope, page, limit) : Promise.resolve(ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID));
  }
  listExceptions(scope: DataQualityScope, filters: DataQualityExceptionFilters) { return validScope(scope) ? this.repo.listExceptions(scope, filters) : Promise.resolve(ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID)); }
  async getException(scope: DataQualityScope, id: number) {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    const result = await this.repo.findException(scope, id);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
  }

  async updateException(actorId: number, scope: DataQualityScope, id: number, patch: DataQualityExceptionPatch, actorRole = "faculty_manager") {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    const existing = await this.repo.findException(scope, id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
    const nextStatus = patch.status ?? existing.value.status;
    if (patch.status && !canTransitionException(existing.value.status, patch.status)) return ErrCode(MessageCode.DATA_QUALITY_TRANSITION_INVALID);
    if ((patch.status === "resolved" || patch.status === "ignored") && !patch.resolutionNote?.trim()) return ErrCode(MessageCode.DATA_QUALITY_RESOLUTION_NOTE_REQUIRED);
    const result = await this.repo.updateException(scope, id, { status: nextStatus, assigneeId: patch.assigneeId, resolutionNote: patch.resolutionNote ?? existing.value.resolutionNote, resolvedAt: patch.status === "resolved" || patch.status === "ignored" ? new Date() : patch.status ? null : existing.value.resolvedAt, resolvedBy: patch.status === "resolved" || patch.status === "ignored" ? actorId : patch.status ? null : existing.value.resolvedBy });
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
    await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "data_quality_exception_updated", entityType: "data_quality_exception", entityId: id, meta: JSON.stringify({ status: patch.status }) });
    return Ok(result.value);
  }

  async reopenException(actorId: number, scope: DataQualityScope, id: number, actorRole = "faculty_manager") {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    const existing = await this.repo.findException(scope, id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
    if (existing.value.status !== "resolved" && existing.value.status !== "ignored" && existing.value.status !== "stale") return ErrCode(MessageCode.DATA_QUALITY_TRANSITION_INVALID);
    const result = await this.repo.updateException(scope, id, { status: "open", resolutionNote: null, resolvedAt: null, resolvedBy: null });
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
    await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "data_quality_exception_updated", entityType: "data_quality_exception", entityId: id, meta: JSON.stringify({ status: "open" }) });
    return Ok(result.value);
  }
}
