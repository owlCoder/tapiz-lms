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
