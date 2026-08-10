import { createHash } from "node:crypto";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { IDataQualityRepository } from "../../../Domain/repositories/dataQuality/IDataQualityRepository";
import type { IDataQualityRemediationRepository } from "../../../Domain/repositories/dataQuality/IDataQualityRemediationRepository";
import type { DataQualityException, DataQualityScope } from "../../../Domain/models/DataQuality";
import type { DataQualityRemediationCreateInput, DataQualityRemediationDetails, RemediationPreview } from "../../../Domain/models/DataQualityRemediation";
import type { IDataQualityRemediationService } from "../../../Domain/services/dataQuality/IDataQualityRemediationService";
import { ErrCode, Ok, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { DATA_QUALITY_REMEDIATION_CATALOG, getRemediationRule, ruleSupportsException, REMEDIATION_RULE_VERSION } from "./remediationCatalog";

const validScope = (scope: DataQualityScope): boolean => (scope.universityId !== undefined) !== (scope.facultyId !== undefined);
const canManage = (role: string): boolean => role === "faculty_manager" || role === "super_admin";

function requestHash(input: DataQualityRemediationCreateInput): string {
  return createHash("sha256").update(JSON.stringify({ scope: input.scope, exceptionIds: [...new Set(input.exceptionIds)].sort((a, b) => a - b), actionCode: input.actionCode })).digest("hex");
}

export class DataQualityRemediationService implements IDataQualityRemediationService {
  constructor(private readonly exceptionRepo: IDataQualityRepository, private readonly repo: IDataQualityRemediationRepository, private readonly audit: IAuditService) {}

  async preview(actorId: number, actorRole: string, input: DataQualityRemediationCreateInput): Promise<Result<DataQualityRemediationDetails>> {
    if (!canManage(actorRole) || !validScope(input.scope)) return ErrCode(MessageCode.ACCESS_DENIED);
    if (!input.idempotencyKey.trim() || input.idempotencyKey.length > 128 || input.exceptionIds.length < 1 || input.exceptionIds.length > 100) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ACTION_INVALID);
    const rule = getRemediationRule(input.actionCode);
    if (!rule) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ACTION_INVALID);
    const ids = [...new Set(input.exceptionIds)];
    const previews: RemediationPreview[] = [];
    for (const exceptionId of ids) {
      const exception = await this.exceptionRepo.findException(input.scope, exceptionId);
      if (!exception.ok) return exception;
      if (!exception.value) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ACTION_INVALID);
      if (actorRole === "faculty_manager" && exception.value.assigneeId !== null && exception.value.assigneeId !== actorId) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ASSIGNEE_DENIED);
      if (exception.value.status === "resolved" || exception.value.status === "ignored") return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ACTION_INVALID);
      if (!ruleSupportsException(rule, exception.value)) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ACTION_INVALID);
      const preview = await this.repo.previewItem(input.scope, exception.value, rule.actionCode);
      if (!preview.ok) return preview;
      if (!preview.value) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ACTION_INVALID);
      previews.push(preview.value);
    }
    const result = await this.repo.createDraft({ scope: input.scope, createdBy: actorId, actionCode: rule.actionCode, ruleVersion: REMEDIATION_RULE_VERSION, idempotencyKey: input.idempotencyKey.trim(), requestHash: requestHash(input), previews });
    if (result.ok) await this.audit.log({ actorId, actorRole, facultyId: input.scope.facultyId ?? null, action: "data_quality_remediation_created", entityType: "data_quality_remediation", entityId: result.value.run.id, meta: JSON.stringify({ actionCode: rule.actionCode, itemCount: previews.length }) });
    return result;
  }

  async approve(actorId: number, actorRole: string, scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>> {
    if (!canManage(actorRole) || !validScope(scope)) return ErrCode(MessageCode.ACCESS_DENIED);
    const existing = await this.repo.getDetails(scope, runId);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_NOT_FOUND);
    if (existing.value.run.status !== "draft") return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_APPROVAL_REQUIRED);
    if (existing.value.run.createdBy === actorId) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_SELF_APPROVAL);
    for (const item of existing.value.items) {
      const exception = await this.exceptionRepo.findException(scope, item.exceptionId);
      if (!exception.ok) return exception;
      if (!exception.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
      if (actorRole === "faculty_manager" && exception.value.assigneeId !== null && exception.value.assigneeId !== actorId) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ASSIGNEE_DENIED);
    }
    const result = await this.repo.approve(scope, runId, actorId);
    if (result.ok && result.value) await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "data_quality_remediation_approved", entityType: "data_quality_remediation", entityId: runId });
    return result.ok && result.value ? Ok(result.value) : result.ok ? ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_NOT_FOUND) : result;
  }

  async apply(actorId: number, actorRole: string, scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>> {
    if (!canManage(actorRole) || !validScope(scope)) return ErrCode(MessageCode.ACCESS_DENIED);
    const existing = await this.repo.getDetails(scope, runId);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_NOT_FOUND);
    for (const item of existing.value.items) {
      const exception = await this.exceptionRepo.findException(scope, item.exceptionId);
      if (!exception.ok) return exception;
      if (!exception.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
      if (actorRole === "faculty_manager" && exception.value.assigneeId !== null && exception.value.assigneeId !== actorId) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_ASSIGNEE_DENIED);
    }
    const result = await this.repo.apply(scope, runId, actorId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_NOT_FOUND);
    await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "data_quality_remediation_applied", entityType: "data_quality_remediation", entityId: runId });
    return Ok(result.value);
  }

  async rollback(actorId: number, actorRole: string, scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>> {
    if (!canManage(actorRole) || !validScope(scope)) return ErrCode(MessageCode.ACCESS_DENIED);
    const result = await this.repo.rollback(scope, runId, actorId);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_NOT_FOUND);
    await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "data_quality_remediation_rolled_back", entityType: "data_quality_remediation", entityId: runId });
    return Ok(result.value);
  }

  async get(scope: DataQualityScope, runId: number): Promise<Result<DataQualityRemediationDetails>> {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    const result = await this.repo.getDetails(scope, runId);
    if (!result.ok) return result;
    return result.value ? Ok(result.value) : ErrCode(MessageCode.DATA_QUALITY_REMEDIATION_NOT_FOUND);
  }

  list(scope: DataQualityScope, page: number, limit: number) {
    return validScope(scope) ? this.repo.list(scope, page, limit) : Promise.resolve(ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID));
  }

  async options(scope: DataQualityScope, exceptionId: number): Promise<Result<{ exception: DataQualityException; options: RemediationPreview[] }>> {
    if (!validScope(scope)) return ErrCode(MessageCode.DATA_QUALITY_SCOPE_INVALID);
    const exception = await this.exceptionRepo.findException(scope, exceptionId);
    if (!exception.ok) return exception;
    if (!exception.value) return ErrCode(MessageCode.DATA_QUALITY_EXCEPTION_NOT_FOUND);
    const options: RemediationPreview[] = [];
    for (const rule of DATA_QUALITY_REMEDIATION_CATALOG) {
      if (!ruleSupportsException(rule, exception.value)) continue;
      const preview = await this.repo.previewItem(scope, exception.value, rule.actionCode);
      if (!preview.ok) return preview;
      if (preview.value) options.push(preview.value);
    }
    return Ok({ exception: exception.value, options });
  }

  process(batchSize = 25) { return this.repo.process(Math.min(Math.max(batchSize, 1), 25)); }
}
