import type { IDepartmentQuotaRepository } from "../../../Domain/repositories/institution/IDepartmentQuotaRepository";
import type { IDepartmentRepository } from "../../../Domain/repositories/institution/IDepartmentRepository";
import type { ILicenseRepository } from "../../../Domain/repositories/license/ILicenseRepository";
import type { IPlanDefinitionRepository } from "../../../Domain/repositories/plan/IPlanDefinitionRepository";
import type { DepartmentQuotaAllocation } from "../../../Domain/models/DepartmentQuotaAllocation";
import type { DepartmentQuotaDto, UpsertDepartmentQuotaDto } from "../../../Domain/dto/admin/DepartmentQuotaDto";
import { Ok, ErrCode, type Result } from "../../../shared/result";
import { MessageCode } from "../../../shared/errorCode";
import { bestLicense, resolveStorageQuotaBytes } from "../license/licenseShared";
import { ensureFacultyDepartment } from "../facultyManager/facultyManagerShared";

function toDto(departmentId: number, allocation: { maxStorageBytes: number | null; maxLicenseSeats: number | null; updatedAt: Date } | null): DepartmentQuotaDto {
  return {
    departmentId,
    maxStorageBytes: allocation?.maxStorageBytes ?? null,
    maxLicenseSeats: allocation?.maxLicenseSeats ?? null,
    updatedAt: allocation ? allocation.updatedAt.toISOString() : null,
  };
}

export class DepartmentQuotaService {
  constructor(
    private readonly quotaRepo: IDepartmentQuotaRepository,
    private readonly departmentRepo: IDepartmentRepository,
    private readonly licenseRepo: ILicenseRepository,
    private readonly planDefinitionRepo: IPlanDefinitionRepository,
  ) {}

  async getQuota(departmentId: number, facultyId: number): Promise<Result<DepartmentQuotaDto>> {
    const department = await ensureFacultyDepartment(this.departmentRepo, departmentId, facultyId, "Departman ne pripada vašem fakultetu");
    if (!department.ok) return department;

    const found = await this.quotaRepo.findByDepartment(departmentId);
    if (!found.ok) return found;
    return Ok(toDto(departmentId, found.value));
  }

  /** Resolved storage-byte quota for the department's own faculty, from the faculty's active license (override) or plan default. */
  private async resolveFacultyStorageQuotaBytes(facultyId: number): Promise<Result<number | null>> {
    const activeLicenses = await this.licenseRepo.findActiveForBinding("faculty", facultyId);
    if (!activeLicenses.ok) return activeLicenses;
    const license = bestLicense(activeLicenses.value);
    const planDef = await this.planDefinitionRepo.findByName(license?.plan ?? "starter");
    const planDefaultBytes = planDef.ok ? planDef.value?.maxStorageBytes ?? null : null;
    return Ok(resolveStorageQuotaBytes(license, planDefaultBytes));
  }

  /** Resolved seat (subject-count) quota for the faculty, mirroring `resolveStorageQuotaBytes`'s override-then-plan-default precedent for `maxSubjects`. */
  private async resolveFacultySeatQuota(facultyId: number): Promise<Result<number | null>> {
    const activeLicenses = await this.licenseRepo.findActiveForBinding("faculty", facultyId);
    if (!activeLicenses.ok) return activeLicenses;
    const license = bestLicense(activeLicenses.value);
    if (license?.maxSubjects != null) return Ok(license.maxSubjects);
    const planDef = await this.planDefinitionRepo.findByName(license?.plan ?? "starter");
    return Ok(planDef.ok ? planDef.value?.maxSubjects ?? null : null);
  }

  async upsertQuota(departmentId: number, facultyId: number, input: UpsertDepartmentQuotaDto, actorId: number): Promise<Result<DepartmentQuotaDto>> {
    const department = await ensureFacultyDepartment(this.departmentRepo, departmentId, facultyId, "Departman ne pripada vašem fakultetu");
    if (!department.ok) return department;

    const maxStorageBytes = input.maxStorageBytes ?? null;
    const maxLicenseSeats = input.maxLicenseSeats ?? null;

    // Resolved outside the lock — these read the faculty's license/plan, not sibling rows,
    // so they can't go stale relative to the sibling-sum check the transaction guards below.
    const facultyStorageQuota = maxStorageBytes != null ? await this.resolveFacultyStorageQuotaBytes(facultyId) : null;
    if (facultyStorageQuota && !facultyStorageQuota.ok) return facultyStorageQuota;
    const facultySeatQuota = maxLicenseSeats != null ? await this.resolveFacultySeatQuota(facultyId) : null;
    if (facultySeatQuota && !facultySeatQuota.ok) return facultySeatQuota;

    // Sibling read + sum-vs-quota validation + write happen inside one faculty-locked transaction
    // (`upsertWithValidation`) so two concurrent PUTs for different departments of the same
    // faculty can't both read a stale sibling total and both pass.
    const saved = await this.quotaRepo.upsertWithValidation(
      departmentId,
      facultyId,
      { maxStorageBytes, maxLicenseSeats, createdBy: actorId },
      (siblings: DepartmentQuotaAllocation[]): Result<void> => {
        const otherSiblings = siblings.filter((s) => s.departmentId !== departmentId);

        if (maxStorageBytes != null && facultyStorageQuota?.ok && facultyStorageQuota.value != null) {
          const otherTotal = otherSiblings.reduce((sum, s) => sum + (s.maxStorageBytes ?? 0), 0);
          if (otherTotal + maxStorageBytes > facultyStorageQuota.value) {
            return ErrCode(MessageCode.DEPARTMENT_QUOTA_EXCEEDS_FACULTY_LIMIT);
          }
        }

        if (maxLicenseSeats != null && facultySeatQuota?.ok && facultySeatQuota.value != null) {
          const otherTotal = otherSiblings.reduce((sum, s) => sum + (s.maxLicenseSeats ?? 0), 0);
          if (otherTotal + maxLicenseSeats > facultySeatQuota.value) {
            return ErrCode(MessageCode.DEPARTMENT_QUOTA_EXCEEDS_FACULTY_LIMIT);
          }
        }

        return Ok(undefined);
      },
    );
    if (!saved.ok) return saved;
    return Ok(toDto(departmentId, saved.value));
  }
}
