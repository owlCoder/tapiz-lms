import type { IStorageSettingsService } from "../../../Domain/services/storageSettings/IStorageSettingsService";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { HttpStorageAdminClient } from "../../../Infrastructure/storage/HttpStorageAdminClient";
import type { ILogger } from "../../../Domain/ports/ILogger";
import type { LicenseBoundType } from "../../../Domain/models/License";
import type { EnableByosStorageDto, StorageSettingsStatusDto } from "../../../Domain/dto/storageSettings/storageSettingsDtos";
import { Err, Ok, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";

export class StorageSettingsService implements IStorageSettingsService {
  constructor(
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
    private readonly storageAdminClient: HttpStorageAdminClient,
    private readonly logger: ILogger,
  ) {}

  private scopeFor(boundType: LicenseBoundType, boundId: number): string {
    return `lms/${boundType}:${boundId}`;
  }

  private async findBinding(boundType: LicenseBoundType, boundId: number) {
    return boundType === "faculty" ? this.facultyRepo.findById(boundId) : this.universityRepo.findById(boundId);
  }

  private async updateBinding(boundType: LicenseBoundType, boundId: number, data: { byosStorageEnabled: boolean; byosStorageProviderId: string | null }) {
    return boundType === "faculty" ? this.facultyRepo.update(boundId, data) : this.universityRepo.update(boundId, data);
  }

  async getStatus(boundType: LicenseBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>> {
    const found = await this.findBinding(boundType, boundId);
    if (!found.ok) return found as Result<StorageSettingsStatusDto>;
    if (!found.value) return Err(boundType === "faculty" ? "Fakultet nije pronađen" : "Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok({
      byosStorageEnabled: found.value.byosStorageEnabled ?? false,
      byosStorageProviderId: found.value.byosStorageProviderId ?? null,
    });
  }

  async enableByosStorage(boundType: LicenseBoundType, boundId: number, input: EnableByosStorageDto): Promise<Result<StorageSettingsStatusDto>> {
    const found = await this.findBinding(boundType, boundId);
    if (!found.ok) return found as Result<StorageSettingsStatusDto>;
    if (!found.value) return Err(boundType === "faculty" ? "Fakultet nije pronađen" : "Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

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
      return Err("Nije moguće povezati storage servis. Pokušajte ponovo.", StatusByCode[ErrorCode.INTERNAL]);
    }

    const updated = await this.updateBinding(boundType, boundId, { byosStorageEnabled: true, byosStorageProviderId: providerId });
    if (!updated.ok) return updated as Result<StorageSettingsStatusDto>;
    return Ok({ byosStorageEnabled: true, byosStorageProviderId: providerId });
  }

  async disableByosStorage(boundType: LicenseBoundType, boundId: number): Promise<Result<StorageSettingsStatusDto>> {
    const found = await this.findBinding(boundType, boundId);
    if (!found.ok) return found as Result<StorageSettingsStatusDto>;
    if (!found.value) return Err(boundType === "faculty" ? "Fakultet nije pronađen" : "Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);

    const scope = this.scopeFor(boundType, boundId);
    try {
      await this.storageAdminClient.deleteProviderScopeBinding(scope);
    } catch (err) {
      this.logger.error("[StorageSettingsService.disableByosStorage] storage service call failed", { scope, error: err });
      return Err("Nije moguće ukloniti storage podešavanje. Pokušajte ponovo.", StatusByCode[ErrorCode.INTERNAL]);
    }

    // New uploads immediately fall back to the shared provider (getProviderIdForScope's
    // no-binding case). Existing files already on the institution's own bucket are left
    // there — same "copy, never delete automatically" policy as the migrate-in direction.
    const updated = await this.updateBinding(boundType, boundId, { byosStorageEnabled: false, byosStorageProviderId: null });
    if (!updated.ok) return updated as Result<StorageSettingsStatusDto>;
    return Ok({ byosStorageEnabled: false, byosStorageProviderId: null });
  }
}
