import type { IStorageSettingsService } from "../../../Domain/services/storageSettings/IStorageSettingsService";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { HttpStorageAdminClient } from "../../../Infrastructure/storage/HttpStorageAdminClient";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { InstitutionBoundType } from "../../../Domain/models/InstitutionBoundType";
import type { EnableByosStorageDto, StorageSettingsStatusDto } from "../../../Domain/dto/storageSettings/storageSettingsDtos";
import { Ok, type Result, ErrCode } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";

export class StorageSettingsService implements IStorageSettingsService {
  constructor(
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
    private readonly storageAdminClient: HttpStorageAdminClient,
    private readonly logger: ILogger,
  ) {}

  private scopeFor(boundType: InstitutionBoundType, boundId: number): string {
    return `lms/${boundType}:${boundId}`;
  }

  private async findBinding(boundType: InstitutionBoundType, boundId: number) {
    return boundType === "faculty" ? this.facultyRepo.findById(boundId) : this.universityRepo.findById(boundId);
  }

  private async updateBinding(boundType: InstitutionBoundType, boundId: number, data: { byosStorageEnabled: boolean; byosStorageProviderId: string | null }) {
    return boundType === "faculty" ? this.facultyRepo.update(boundId, data) : this.universityRepo.update(boundId, data);
  }

  async getStatus(boundType: InstitutionBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>> {
    const found = await this.findBinding(boundType, boundId);
    if (!found.ok) return found as Result<StorageSettingsStatusDto>;
    if (!found.value) return ErrCode(boundType === "faculty" ? MessageCode.FACULTY_NOT_FOUND : MessageCode.UNIVERSITY_NOT_FOUND);
    return Ok({
      byosStorageEnabled: found.value.byosStorageEnabled ?? false,
      byosStorageProviderId: found.value.byosStorageProviderId ?? null,
    });
  }

  async enableByosStorage(boundType: InstitutionBoundType, boundId: number, input: EnableByosStorageDto): Promise<Result<StorageSettingsStatusDto>> {
    if (this.storageAdminClient.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const found = await this.findBinding(boundType, boundId);
    if (!found.ok) return found as Result<StorageSettingsStatusDto>;
    if (!found.value) return ErrCode(boundType === "faculty" ? MessageCode.FACULTY_NOT_FOUND : MessageCode.UNIVERSITY_NOT_FOUND);

    const scope = this.scopeFor(boundType, boundId);
    const providerId = `byos-${boundType}-${boundId}`;

    try {
      await this.storageAdminClient.createByosProvider({
        id: providerId,
        endpoint: input.endpoint,
        region: input.region,
        bucket: input.bucket,
        accessKeyId: input.accessKeyId,
        secretAccessKey: input.secretAccessKey,
      });
      await this.storageAdminClient.setProviderScopeBinding(scope, providerId);
      if (input.migrateExisting) {
        const defaultProviderId = await this.storageAdminClient.getDefaultProviderId();
        await this.storageAdminClient.createProviderMigration(defaultProviderId, providerId, scope);
      }
    } catch (err) {
      this.logger.error("[StorageSettingsService.enableByosStorage] storage service call failed", { scope, providerId, error: err });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    const updated = await this.updateBinding(boundType, boundId, { byosStorageEnabled: true, byosStorageProviderId: providerId });
    if (!updated.ok) return updated as Result<StorageSettingsStatusDto>;
    return Ok({ byosStorageEnabled: true, byosStorageProviderId: providerId });
  }

  async disableByosStorage(boundType: InstitutionBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>> {
    if (this.storageAdminClient.disabled) return ErrCode(MessageCode.FILE_STORAGE_UNAVAILABLE);

    const found = await this.findBinding(boundType, boundId);
    if (!found.ok) return found as Result<StorageSettingsStatusDto>;
    if (!found.value) return ErrCode(boundType === "faculty" ? MessageCode.FACULTY_NOT_FOUND : MessageCode.UNIVERSITY_NOT_FOUND);

    const scope = this.scopeFor(boundType, boundId);
    try {
      await this.storageAdminClient.deleteProviderScopeBinding(scope);
    } catch (err) {
      this.logger.error("[StorageSettingsService.disableByosStorage] storage service call failed", { scope, error: err });
      return ErrCode(MessageCode.INTERNAL_ERROR);
    }

    // New uploads immediately fall back to the shared provider (getProviderIdForScope's
    // no-binding case). Existing files already on the institution's own bucket are left
    // there — same "copy, never delete automatically" policy as the migrate-in direction.
    const updated = await this.updateBinding(boundType, boundId, { byosStorageEnabled: false, byosStorageProviderId: null });
    if (!updated.ok) return updated as Result<StorageSettingsStatusDto>;
    return Ok({ byosStorageEnabled: false, byosStorageProviderId: null });
  }
}
