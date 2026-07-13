import type { EffectiveLicenseSnapshot, LicenseBoundType } from "../../../Domain/models/License";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IPlanDefinitionRepository } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import type { HttpStorageAdminClient } from "../../../Infrastructure/storage/HttpStorageAdminClient";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { Err, Ok, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { getLicenseSnapshot, setLicenseSnapshot } from "../../../Infrastructure/cache/licenseCache";
import { bestLicense, resolveStorageQuotaBytes, type LicenseSnapshotColumns, snapshotFromLicense } from "./licenseShared";

export class LicenseSnapshotService {
  constructor(
    private readonly licenseRepo: ILicenseRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
    private readonly planDefinitionRepo: IPlanDefinitionRepository,
    private readonly storageAdminClient: HttpStorageAdminClient,
    private readonly logger: ILogger,
  ) {}

  async ensureBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<void>> {
    const res = boundType === "faculty" ? await this.facultyRepo.findById(boundId) : await this.universityRepo.findById(boundId);
    if (!res.ok) return res as Result<void>;
    if (!res.value) return Err(boundType === "faculty" ? "Fakultet nije pronađen" : "Univerzitet nije pronađen", StatusByCode[ErrorCode.NOT_FOUND]);
    return Ok(undefined);
  }

  async syncBindingSnapshot(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    const active = await this.licenseRepo.findActiveForBinding(boundType, boundId);
    if (!active.ok) return active as Result<EffectiveLicenseSnapshot>;
    const best = bestLicense(active.value);
    const snap = snapshotFromLicense(best);
    const data: LicenseSnapshotColumns = {
      plan: snap.plan,
      licenseActive: snap.licenseActive,
      licenseId: snap.licenseId,
      licenseExpiresAt: snap.licenseExpiresAt ? new Date(snap.licenseExpiresAt) : null,
      licenseUpdatedAt: new Date(),
    };
    const updated = boundType === "faculty" ? await this.facultyRepo.update(boundId, data) : await this.universityRepo.update(boundId, data);
    if (!updated.ok) return updated as Result<EffectiveLicenseSnapshot>;
    await setLicenseSnapshot(boundType, boundId, snap);
    await this.syncStorageQuota(boundType, boundId, best, snap.plan);
    return Ok(snap);
  }

  /**
   * Pushes the resolved storage quota (license override, else plan default,
   * else unlimited) to Tapiz Storage v2 so it enforces the same limit LMS
   * shows in the admin UI. Best-effort: a storage-service outage must not
   * block license issuance/activation, so failures are logged, not thrown.
   */
  private async syncStorageQuota(boundType: LicenseBoundType, boundId: number, license: Parameters<typeof resolveStorageQuotaBytes>[0], plan: EffectiveLicenseSnapshot["plan"]): Promise<void> {
    const planDef = await this.planDefinitionRepo.findByName(plan);
    const planDefaultBytes = planDef.ok ? planDef.value?.maxStorageBytes ?? null : null;
    const limitBytes = resolveStorageQuotaBytes(license, planDefaultBytes);
    const scope = `lms/${boundType}:${boundId}`;
    try {
      if (limitBytes != null) {
        await this.storageAdminClient.setQuota(scope, limitBytes);
      } else {
        await this.storageAdminClient.deleteQuota(scope);
      }
    } catch (err) {
      this.logger.error("[LicenseSnapshotService.syncStorageQuota] storage quota sync failed", { scope, limitBytes, error: err });
    }
  }

  async getCurrentForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    const cached = await getLicenseSnapshot(boundType, boundId);
    if (cached) return Ok(cached);

    const binding = await this.ensureBinding(boundType, boundId);
    if (!binding.ok) return binding as Result<EffectiveLicenseSnapshot>;
    return this.syncBindingSnapshot(boundType, boundId);
  }
}
