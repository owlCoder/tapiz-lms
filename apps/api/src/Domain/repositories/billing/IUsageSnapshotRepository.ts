import type { Result } from "../../../shared/result";
import type { UsageSnapshot } from "../../models/UsageSnapshot";
import type { LicenseBoundType } from "../../models/License";

export interface CreateUsageSnapshotData {
  boundType: LicenseBoundType;
  boundId: number;
  activeStudentCount: number;
  storageBytesUsed: number;
  storageBytesQuota: number | null;
}

export interface IUsageSnapshotRepository {
  create(data: CreateUsageSnapshotData): Promise<Result<UsageSnapshot>>;
  /** Bulk insert for the capture cron; returns how many rows were written. */
  createMany(rows: CreateUsageSnapshotData[]): Promise<Result<number>>;
  /** Chronological (oldest first), capped to the most recent `limit` snapshots — enough points for a linear fit without unbounded growth. */
  findRecent(boundType: LicenseBoundType, boundId: number, limit: number): Promise<Result<UsageSnapshot[]>>;
}
