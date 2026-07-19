import type { Result } from "../../../shared/result";
import type { DepartmentQuotaAllocation } from "../../models/DepartmentQuotaAllocation";

export interface UpsertDepartmentQuotaData {
  maxStorageBytes: number | null;
  maxLicenseSeats: number | null;
  createdBy: number;
}

export interface IDepartmentQuotaRepository {
  findByDepartment(departmentId: number): Promise<Result<DepartmentQuotaAllocation | null>>;
  /** All sibling allocations under the same faculty, for the sum-vs-quota validation — joins through `departments.facultyId`. */
  findByFaculty(facultyId: number): Promise<Result<DepartmentQuotaAllocation[]>>;
  upsert(departmentId: number, data: UpsertDepartmentQuotaData): Promise<Result<DepartmentQuotaAllocation>>;
  /**
   * Atomic read-validate-write: locks every department row under `facultyId` (`SELECT ... FOR
   * UPDATE`), re-reads sibling allocations under that lock, runs `validate(siblings)` (the
   * sum-vs-faculty-quota check), and only upserts if it returns `Ok`. Serializes concurrent quota
   * upserts for the same faculty so two concurrent PUTs can't both read a stale sibling total and
   * both pass validation (see `DepartmentQuotaService.upsertQuota`).
   */
  upsertWithValidation(
    departmentId: number,
    facultyId: number,
    data: UpsertDepartmentQuotaData,
    validate: (siblings: DepartmentQuotaAllocation[]) => Result<void>,
  ): Promise<Result<DepartmentQuotaAllocation>>;
}
