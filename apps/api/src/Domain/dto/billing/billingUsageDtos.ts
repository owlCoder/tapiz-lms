import type { LicenseBoundType } from "../../models/License";

export interface BillingUsageSnapshotDto {
  boundType: LicenseBoundType;
  boundId: number;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  periodStart: string;
  periodEnd: string;
}

export interface FacultyUsageRowDto {
  facultyId: number;
  facultyName: string;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
}

export interface UniversityUsageOverviewDto {
  universityId: number;
  universityName: string;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  faculties: FacultyUsageRowDto[];
}
