import { and, desc, eq } from "drizzle-orm";
import type { Db } from "../../db/index";
import { usageSnapshots } from "../../db/schema";
import type { UsageSnapshot } from "../../../Domain/models/UsageSnapshot";
import type { LicenseBoundType } from "../../../Domain/models/License";
import type {
  CreateUsageSnapshotData,
  IUsageSnapshotRepository,
} from "../../../Domain/repositories/billing/IUsageSnapshotRepository";
import { MessageCode } from "../../../shared/errorCode";
import { Ok, type Result, ErrCodeFrom } from "../../../shared/result";
import { getAppLogger } from "../../logging/appLogger";
import { repoTry } from "../repoTry";
import { insertAndReturn } from "../shared/mysqlWrites";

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

  create(data: CreateUsageSnapshotData): Promise<Result<UsageSnapshot>> {
    return repoTry("UsageSnapshotRepository.create", MessageCode.INTERNAL_ERROR, async () => {
      const row = await insertAndReturn(this.db, usageSnapshots, data);
      return rowToSnapshot(row);
    });
  }

  async createMany(rows: CreateUsageSnapshotData[]): Promise<Result<number>> {
    if (rows.length === 0) return Ok(0);
    try {
      // One INSERT for the whole cron batch: the per-binding loop this replaced spent one
      // round-trip per active license, which on a `max: 1` pool approached the 60s function limit.
      // A successful MySQL multi-row INSERT inserts the full batch. No generated IDs
      // are needed, so keep this as one statement rather than relying on ID arithmetic.
      await this.db.insert(usageSnapshots).values(rows);
      return Ok(rows.length);
    } catch (e) {
      getAppLogger().error("[UsageSnapshotRepository.createMany]", e);
      return ErrCodeFrom(MessageCode.INTERNAL_ERROR, e);
    }
  }

  findRecent(boundType: LicenseBoundType, boundId: number, limit: number): Promise<Result<UsageSnapshot[]>> {
    return repoTry("UsageSnapshotRepository.findRecent", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db.select().from(usageSnapshots)
        .where(and(eq(usageSnapshots.boundType, boundType), eq(usageSnapshots.boundId, boundId)))
        .orderBy(desc(usageSnapshots.capturedAt))
        .limit(limit);
      return rows.reverse().map(rowToSnapshot);
    });
  }
}
