export interface DepartmentUsageSmerRowDto {
  smer: string;
  activeStudentCount: number;
}

export interface DepartmentUsageRowDto {
  departmentId: number;
  departmentName: string;
  maxStorageBytes: number | null;
  maxLicenseSeats: number | null;
  /** Approximated via subject enrollment through the department's assistants — see `DepartmentUsageService`; not a direct department roster. */
  activeStudentCount: number;
  /** Same approximation, broken down by `students.smer`. Sums to `activeStudentCount`. */
  bySmer: DepartmentUsageSmerRowDto[];
}
