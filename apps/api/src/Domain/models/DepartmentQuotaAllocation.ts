export interface DepartmentQuotaAllocation {
  id: number;
  departmentId: number;
  maxStorageBytes: number | null;
  createdBy: number;
  createdAt: Date;
  updatedAt: Date;
}
