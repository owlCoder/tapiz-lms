import type { Result } from "../../../shared/result";
import type { DepartmentQuotaAllocation } from "../../models/DepartmentQuotaAllocation";

export interface UpsertDepartmentQuotaData {
  maxStorageBytes: number | null;
  createdBy: number;
}

export interface IDepartmentQuotaRepository {
  findByDepartment(departmentId: number): Promise<Result<DepartmentQuotaAllocation | null>>;
  /** Every allocation under one faculty, joined through `departments.facultyId`. */
  findByFaculty(facultyId: number): Promise<Result<DepartmentQuotaAllocation[]>>;
  upsert(departmentId: number, data: UpsertDepartmentQuotaData): Promise<Result<DepartmentQuotaAllocation>>;
}
