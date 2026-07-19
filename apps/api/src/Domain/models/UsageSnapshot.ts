import type { LicenseBoundType } from "./License";

export interface UsageSnapshot {
  id: number;
  boundType: LicenseBoundType;
  boundId: number;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
  capturedAt: Date;
}
