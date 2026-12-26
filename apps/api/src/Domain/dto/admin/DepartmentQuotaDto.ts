export interface DepartmentQuotaDto {
  departmentId: number;
  maxStorageBytes: number | null;
  updatedAt: string | null;
}

export interface UpsertDepartmentQuotaDto {
  maxStorageBytes?: number | null;
}
