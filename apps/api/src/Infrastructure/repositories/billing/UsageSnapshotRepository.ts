import { and, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { usageSnapshots } from "../../db/schema";
import type { UsageSnapshot } from "../../../Domain/models/UsageSnapshot";
import type { LicenseBoundType } from "../../../Domain/models/License";
import type {
  CreateUsageSnapshotData,
  IUsageSnapshotRepository,
} from "../../../Domain/repositories/billing/IUsageSnapshotRepository";
import { ErrorCode, StatusByCode } from "../../../shared/errorCode";
import { Ok, Err, type Result } from "../../../shared/result";

function rowToSnapshot(row: typeof usageSnapshots.$inferSelect): UsageSnapshot {
  return {
    id: row.id,
    boundType: row.boundType as LicenseBoundType,
    boundId: row.boundId,
    activeStudentCount: row.activeStudentCount,
    storageBytesUsed: row.storageBytesUsed,
    storageBytesQuota: row.storageBytesQuota,
    capturedAt: row.capturedAt,
  };
}

export class UsageSnapshotRepository implements IUsageSnapshotRepository {
  constructor(private readonly db: Db) {}

  async create(data: CreateUsageSnapshotData): Promise<Result<UsageSnapshot>> {
    try {
      const [row] = await this.db.insert(usageSnapshots).values(data).returning();
      return Ok(rowToSnapshot(row));
    } catch {
      return Err("Greška pri čuvanju usage snapshot-a", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async createMany(rows: CreateUsageSnapshotData[]): Promise<Result<number>> {
    if (rows.length === 0) return Ok(0);
    try {
      // One INSERT for the whole cron batch: the per-binding loop this replaced spent one
      // round-trip per active license, which on a `max: 1` pool approached the 60s function limit.
      const inserted = await this.db.insert(usageSnapshots).values(rows).returning({ id: usageSnapshots.id });
      return Ok(inserted.length);
    } catch {
      return Err("Greška pri čuvanju usage snapshot-a", StatusByCode[ErrorCode.INTERNAL]);
    }
  }

  async findRecent(boundType: LicenseBoundType, boundId: number, limit: number): Promise<Result<UsageSnapshot[]>> {
    try {
      const rows = await this.db.select().from(usageSnapshots)
        .where(and(eq(usageSnapshots.boundType, boundType), eq(usageSnapshots.boundId, boundId)))
        .orderBy(desc(usageSnapshots.capturedAt))
        .limit(limit);
      return Ok(rows.reverse().map(rowToSnapshot));
    } catch {
      return Err("Greška pri učitavanju usage snapshot-a", StatusByCode[ErrorCode.INTERNAL]);
    }
  }
}
