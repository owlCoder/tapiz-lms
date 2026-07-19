export interface DepartmentUsageSmerRowDto {
  smer: string;
  activeStudentCount: number;
}

export interface DepartmentUsageRowDto {
  departmentId: number;
  departmentName: string;
  maxStorageBytes: number | null;
  maxLicenseSeats: number | null;
  activeStudentCount: number;
  bySmer: DepartmentUsageSmerRowDto[];
}
