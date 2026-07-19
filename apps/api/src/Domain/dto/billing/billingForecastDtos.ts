import type { LicenseBoundType } from "../../models/License";

export interface BillingUsageForecastDto {
  boundType: LicenseBoundType;
  boundId: number;
  /** Number of historical snapshots the forecast is based on. */
  sampleSize: number;
  /** Storage growth rate implied by the linear fit, bytes/day (can be negative/zero). */
  storageBytesPerDayTrend: number;
  /** null when fewer than 2 snapshots, no storage quota is set, or the trend isn't growing (no meaningful ETA). */
  daysUntilStorageQuotaExceeded: number | null;
}
