import type { IApiContractRepository } from "../../../Domain/repositories/apiContract/IApiContractRepository";
import type { IApiContractService, ApiContractChangeInput, ApiContractScope, ApiContractSubscriptionInput, ApiContractVersionInput, ApiContractVersionPatch } from "../../../Domain/services/apiContract/IApiContractService";
import type { IAuditService } from "../../../Domain/services/audit/IAuditService";
import type { Result } from "../../../shared/result";
import { ErrCode, Ok } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import type { ApiContractChange, ApiContractVersion } from "../../../Domain/models/ApiContractVersion";
import { validateApiContractDates, validateApiContractTransition } from "./apiContractRules";

function dateOrNull(value: string | null | undefined): Date | null {
  if (value === null || value === undefined) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function invalidDate(value: string | null | undefined): boolean {
  return value !== null && value !== undefined && Number.isNaN(new Date(value).getTime());
}

export class ApiContractService implements IApiContractService {
  constructor(private readonly repo: IApiContractRepository, private readonly audit: IAuditService) {}

  listVersions() { return this.repo.listVersions(); }
  getVersion(id: number) { return this.repo.findVersion(id).then((r) => r.ok && !r.value ? ErrCode(MessageCode.API_CONTRACT_VERSION_NOT_FOUND) : r as Result<ApiContractVersion>); }

  async createVersion(actorId: number, input: ApiContractVersionInput): Promise<Result<ApiContractVersion>> {
    if (invalidDate(input.releaseAt) || invalidDate(input.deprecationAt) || invalidDate(input.sunsetAt)) return ErrCode(MessageCode.API_CONTRACT_DATE_INVALID);
    const releaseAt = dateOrNull(input.releaseAt)!;
    const deprecationAt = dateOrNull(input.deprecationAt);
    const sunsetAt = dateOrNull(input.sunsetAt);
    if (validateApiContractDates(input.status, releaseAt, deprecationAt, sunsetAt)) return ErrCode(MessageCode.API_CONTRACT_DATE_INVALID);
    const result = await this.repo.createVersion(actorId, input, { releaseAt, deprecationAt, sunsetAt });
    if (result.ok) await this.audit.log({ actorId, actorRole: "super_admin", facultyId: null, action: "api_contract_version_created", entityType: "api_contract_version", entityId: result.value.id });
    return result;
  }

  async updateVersion(actorId: number, id: number, input: ApiContractVersionPatch): Promise<Result<ApiContractVersion>> {
    const existing = await this.repo.findVersion(id);
    if (!existing.ok) return existing;
    if (!existing.value) return ErrCode(MessageCode.API_CONTRACT_VERSION_NOT_FOUND);
    const status = input.status ?? existing.value.status;
    if (!validateApiContractTransition(existing.value.status, status)) return ErrCode(MessageCode.API_CONTRACT_TRANSITION_INVALID);
    if (invalidDate(input.releaseAt) || invalidDate(input.deprecationAt) || invalidDate(input.sunsetAt)) return ErrCode(MessageCode.API_CONTRACT_DATE_INVALID);
    const releaseAt = input.releaseAt === undefined ? existing.value.releaseAt : dateOrNull(input.releaseAt)!;
    const deprecationAt = input.deprecationAt === undefined ? existing.value.deprecationAt : dateOrNull(input.deprecationAt);
    const sunsetAt = input.sunsetAt === undefined ? existing.value.sunsetAt : dateOrNull(input.sunsetAt);
    if (validateApiContractDates(status, releaseAt, deprecationAt, sunsetAt)) return ErrCode(MessageCode.API_CONTRACT_DATE_INVALID);
    const result = await this.repo.updateVersion(actorId, id, input, {
      ...(input.releaseAt !== undefined ? { releaseAt } : {}),
      ...(input.deprecationAt !== undefined ? { deprecationAt } : {}),
      ...(input.sunsetAt !== undefined ? { sunsetAt } : {}),
    });
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.API_CONTRACT_VERSION_NOT_FOUND);
    await this.audit.log({ actorId, actorRole: "super_admin", facultyId: null, action: "api_contract_version_updated", entityType: "api_contract_version", entityId: id, meta: JSON.stringify({ status }) });
    return Ok(result.value);
  }

  async addChange(actorId: number, versionId: number, input: ApiContractChangeInput): Promise<Result<ApiContractChange>> {
    const version = await this.repo.findVersion(versionId);
    if (!version.ok) return version;
    if (!version.value) return ErrCode(MessageCode.API_CONTRACT_VERSION_NOT_FOUND);
    const result = await this.repo.createChange(versionId, input);
    if (result.ok) await this.audit.log({ actorId, actorRole: "super_admin", facultyId: null, action: "api_contract_change_created", entityType: "api_contract_version", entityId: versionId, meta: JSON.stringify({ breaking: input.breaking, path: input.path }) });
    return result;
  }

  listChanges(versionId: number) { return this.repo.listChanges(versionId); }

  async changelog(): Promise<Result<Array<ApiContractVersion & { changes: ApiContractChange[] }>>> {
    const versions = await this.repo.listVersions();
    if (!versions.ok) return versions;
    const visible: Array<ApiContractVersion & { changes: ApiContractChange[] }> = [];
    for (const version of versions.value) {
      const changes = await this.repo.listChanges(version.id);
      if (!changes.ok) return changes;
      visible.push({ ...version, changes: changes.value });
    }
    return Ok(visible);
  }

  listSubscriptions(scope: ApiContractScope) { return this.repo.listSubscriptions(scope); }

  async upsertSubscription(actorId: number, scope: ApiContractScope, input: ApiContractSubscriptionInput, actorRole = "faculty_manager") {
    const binding = await this.repo.findApiKeyBinding(input.apiKeyId);
    if (!binding.ok) return binding;
    if (!binding.value) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    const owns = (scope.facultyId !== undefined && binding.value.facultyId === scope.facultyId) || (scope.universityId !== undefined && binding.value.universityId === scope.universityId);
    if (!owns) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    const result = await this.repo.upsertSubscription(scope, input);
    if (!result.ok) return result;
    if (!result.value) return ErrCode(MessageCode.API_KEY_NOT_FOUND);
    await this.audit.log({ actorId, actorRole, facultyId: scope.facultyId ?? null, action: "api_change_subscription_updated", entityType: "api_change_subscription", entityId: result.value.id, meta: JSON.stringify({ channel: input.channel, active: input.active }) });
    return Ok(result.value);
  }
}
