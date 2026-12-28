import { and, desc, eq, gte, like, lt, lte, or, sql } from "drizzle-orm";
import type { Db } from "../../db/index";
import { storageAuditLog, storageFiles, storageObjects, storageOperations } from "../../db/schema";
import { MessageCode } from "../../../shared/errorCode";
import type { Result } from "../../../shared/result";
import type { StorageAuditEntry, StorageAuditQuery, StorageScopeTotal } from "../../../Domain/dto/storage/storageDtos";
import type { IStorageUsageRepository, StorageOperationClass } from "../../../Domain/repositories/storage/IStorageUsageRepository";
import { repoTry } from "../repoTry";
import { likePrefix, pageCursor, readPageCursor } from "./storageQueries";

const sizeSum = (column: typeof storageFiles.sizeBytes | typeof storageObjects.sizeBytes) =>
  sql<string>`COALESCE(SUM(${column}), 0)`;
const rowCount = sql<string>`COUNT(*)`;

export class StorageUsageRepository implements IStorageUsageRepository {
  constructor(private readonly db: Db) {}

  scopeBytes(scope: string): Promise<Result<number>> {
    return repoTry("StorageUsageRepository.scopeBytes", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ bytes: sizeSum(storageFiles.sizeBytes) }).from(storageFiles)
        .where(or(eq(storageFiles.scope, scope), like(storageFiles.scope, likePrefix(`${scope}/`))));
      return Number(row?.bytes ?? 0);
    });
  }

  totalsByScope(): Promise<Result<StorageScopeTotal[]>> {
    return repoTry("StorageUsageRepository.totalsByScope", MessageCode.INTERNAL_ERROR, async () => {
      const rows = await this.db
        .select({ scope: storageFiles.scope, bytes: sizeSum(storageFiles.sizeBytes), files: rowCount })
        .from(storageFiles)
        .groupBy(storageFiles.scope)
        .orderBy(storageFiles.scope);
      return rows.map((row) => ({ scope: row.scope, usedBytes: Number(row.bytes), fileCount: Number(row.files) }));
    });
  }

  objectTotals(): Promise<Result<{ objects: number; bytes: number }>> {
    return repoTry("StorageUsageRepository.objectTotals", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select({ objects: rowCount, bytes: sizeSum(storageObjects.sizeBytes) }).from(storageObjects);
      return { objects: Number(row?.objects ?? 0), bytes: Number(row?.bytes ?? 0) };
    });
  }

  uploadsPerDay(since: Date): Promise<Result<{ date: string; bytesAdded: number; filesAdded: number }[]>> {
    return repoTry("StorageUsageRepository.uploadsPerDay", MessageCode.INTERNAL_ERROR, async () => {
      const day = sql<string>`DATE_FORMAT(${storageFiles.createdAt}, '%Y-%m-%d')`;
      const rows = await this.db
        .select({ date: day, bytes: sizeSum(storageFiles.sizeBytes), files: rowCount })
        .from(storageFiles)
        .where(gte(storageFiles.createdAt, since))
        // By position: TiDB does not match the grouped expression to the selected one.
        .groupBy(sql`1`)
        .orderBy(sql`1`);
      return rows.map((row) => ({ date: row.date, bytesAdded: Number(row.bytes), filesAdded: Number(row.files) }));
    });
  }

  operations(period: string): Promise<Result<{ classAOps: number; classBOps: number }>> {
    return repoTry("StorageUsageRepository.operations", MessageCode.INTERNAL_ERROR, async () => {
      const [row] = await this.db.select().from(storageOperations).where(eq(storageOperations.period, period)).limit(1);
      return { classAOps: row?.classAOps ?? 0, classBOps: row?.classBOps ?? 0 };
    });
  }

  recordOperation(period: string, operation: StorageOperationClass): Promise<Result<void>> {
    return repoTry("StorageUsageRepository.recordOperation", MessageCode.INTERNAL_ERROR, async () => {
      const column = operation === "A" ? storageOperations.classAOps : storageOperations.classBOps;
      const key = operation === "A" ? "classAOps" : "classBOps";
      await this.db.insert(storageOperations)
        .values({ period, [key]: 1, updatedAt: new Date() })
        .onDuplicateKeyUpdate({ set: { [key]: sql`${column} + 1`, updatedAt: new Date() } });
    });
  }

  writeAudit(entry: { actor: string; action: string; scope?: string | null; fileId?: string | null; detail?: Record<string, unknown> }): Promise<Result<void>> {
    return repoTry("StorageUsageRepository.writeAudit", MessageCode.INTERNAL_ERROR, async () => {
      await this.db.insert(storageAuditLog).values({
        createdAt: new Date(),
        actor: entry.actor,
        action: entry.action,
        scope: entry.scope ?? null,
        fileId: entry.fileId ?? null,
        detail: entry.detail ?? {},
      });
    });
  }

  searchAudit(query: StorageAuditQuery): Promise<Result<{ data: StorageAuditEntry[]; nextCursor: string | null }>> {
    return repoTry("StorageUsageRepository.searchAudit", MessageCode.INTERNAL_ERROR, async () => {
      const after = readPageCursor(query.cursor);
      const rows = await this.db.select().from(storageAuditLog)
        .where(and(
          query.scope ? like(storageAuditLog.scope, likePrefix(query.scope)) : undefined,
          query.actor ? eq(storageAuditLog.actor, query.actor) : undefined,
          query.action ? eq(storageAuditLog.action, query.action) : undefined,
          query.from ? gte(storageAuditLog.createdAt, new Date(query.from)) : undefined,
          query.to ? lte(storageAuditLog.createdAt, new Date(query.to)) : undefined,
          after
            ? or(lt(storageAuditLog.createdAt, after.at), and(eq(storageAuditLog.createdAt, after.at), lt(storageAuditLog.id, Number(after.id))))
            : undefined,
        ))
        .orderBy(desc(storageAuditLog.createdAt), desc(storageAuditLog.id))
        .limit(query.limit + 1);
      const data = rows.slice(0, query.limit);
      const last = data[data.length - 1];
      return {
        data: data.map(({ createdAt, ...entry }) => ({ ...entry, ts: createdAt })),
        nextCursor: rows.length > query.limit && last ? pageCursor(last.createdAt, last.id) : null,
      };
    });
  }
}
