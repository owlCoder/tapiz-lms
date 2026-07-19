export interface DepartmentQuotaAllocation {
  id: number;
  departmentId: number;
  maxStorageBytes: number | null;
  maxLicenseSeats: number | null;
  createdBy: number;
  createdAt: Date;
  updatedAt: Date;
}
