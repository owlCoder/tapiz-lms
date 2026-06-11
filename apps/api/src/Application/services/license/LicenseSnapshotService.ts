import type { EffectiveLicenseSnapshot, LicenseBoundType } from "../../../Domain/models/License";
import type { IFacultyRepository } from "../../../Domain/repositories/institution/IFacultyRepository";
import type { IUniversityRepository } from "../../../Domain/repositories/institution/IUniversityRepository";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import { Err, Ok, type Result } from "../../../shared/result";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { getLicenseSnapshot, setLicenseSnapshot } from "../../../Infrastructure/cache/licenseCache";
import { bestLicense, type LicenseSnapshotColumns, snapshotFromLicense } from "./licenseShared";

export class LicenseSnapshotService {
  constructor(
    private readonly licenseRepo: ILicenseRepository,
    private readonly facultyRepo: IFacultyRepository,
    private readonly universityRepo: IUniversityRepository,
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
    return Ok(snap);
  }

  async getCurrentForBinding(boundType: LicenseBoundType, boundId: number): Promise<Result<EffectiveLicenseSnapshot>> {
    const cached = await getLicenseSnapshot(boundType, boundId);
    if (cached) return Ok(cached);

    const binding = await this.ensureBinding(boundType, boundId);
    if (!binding.ok) return binding as Result<EffectiveLicenseSnapshot>;
    return this.syncBindingSnapshot(boundType, boundId);
  }
}
