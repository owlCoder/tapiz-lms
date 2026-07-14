/**
 * `provider_migrate` job executor — moves an institution's existing objects
 * from one provider to another (the "shared Tapiz bucket -> their own BYOS
 * bucket" case, opt-in Phase 3). Copy-verify-repoint per object:
 *
 *   1. Copy bytes from the source provider to the destination provider.
 *   2. Verify the destination object's size matches (checksum re-derived on
 *      write via S3CompatibleProvider's put(), which already returns size).
 *   3. Repoint every `objects` row (and thus every `file_versions` that
 *      references it) from the old provider id to a new object row on the
 *      destination provider — never mutates in place, since the same sha256
 *      may already exist on the destination (dedup) or on other providers
 *      still in use.
 *   4. Only after every object under `scopePrefix` is migrated does the job
 *      mark itself "completed"; the source objects are left in place (not
 *      deleted) — this is a copy, not a move, so a failed/partial migration
 *      never leaves files unreachable. Cleanup of orphaned source objects is
 *      a separate, manual admin action (not automated here — deleting
 *      another tenant's former bucket contents automatically is too risky
 *      for a first version).
 *
 * Runs in small batches per `tickJobs()` invocation (not all-at-once) so a
 * large institution's migration doesn't block the shared cron tick; progress
 * is persisted on the job row itself (`payload.cursor`, `payload.migratedObjects`,
 * `payload.totalObjects`) so it resumes correctly across ticks.
 */
import { eq, and, gt, asc, sql } from "drizzle-orm";
import { db } from "../db/client";
import { objects, files, jobs } from "../db/schema";
import { getProvider } from "../providers/ProviderRegistry";
import { objectKeyForSha256 } from "./keyBuilder";
import { writeAudit } from "./auditService";

const BATCH_SIZE = 25;

export interface ProviderMigrateJobPayload {
  fromProviderId: string;
  toProviderId: string;
  scopePrefix?: string;
  cursor?: string; // last migrated objects.id, for resuming across ticks
  migratedObjects?: number;
  totalObjects?: number;
}

export class MigrationIncompleteError extends Error {
  constructor(public readonly remaining: number) {
    super(`Migration batch complete, ${remaining} objects remaining — will resume next tick`);
  }
}

/**
 * Processes one batch of objects for a `provider_migrate` job. Throws
 * `MigrationIncompleteError` (a soft "not done yet" signal, not a real
 * failure) when objects remain so `tickJobs()`'s retry/backoff path
 * re-queues it promptly instead of waiting out the exponential backoff meant
 * for real errors — see the caller in jobsService.ts.
 */
export async function runProviderMigrationBatch(
  jobId: number,
  payload: ProviderMigrateJobPayload,
): Promise<void> {
  const { fromProviderId, toProviderId, scopePrefix } = payload;
  if (fromProviderId === toProviderId) throw new Error("fromProviderId and toProviderId must differ");

  if (payload.totalObjects === undefined) {
    const total = await countMigratableObjects(fromProviderId, scopePrefix);
    payload.totalObjects = total;
    payload.migratedObjects = 0;
  }

  const candidates = await selectBatch(fromProviderId, scopePrefix, payload.cursor);
  if (candidates.length === 0) {
    await writeAudit({
      actor: "system:provider_migrate",
      action: "provider.migrate.completed",
      scope: scopePrefix,
      detail: { fromProviderId, toProviderId, migratedObjects: payload.migratedObjects, totalObjects: payload.totalObjects },
    });
    return; // done — caller marks the job "done"
  }

  const fromProvider = await getProvider(fromProviderId);
  const toProvider = await getProvider(toProviderId);

  for (const obj of candidates) {
    await migrateOneObject(obj, fromProvider, toProvider, toProviderId);
    payload.migratedObjects = (payload.migratedObjects ?? 0) + 1;
    payload.cursor = obj.id;
  }

  await db.update(jobs).set({ payload: { ...payload } }).where(eq(jobs.id, jobId));

  const remaining = (payload.totalObjects ?? 0) - (payload.migratedObjects ?? 0);
  if (remaining > 0) throw new MigrationIncompleteError(remaining);
}

async function countMigratableObjects(fromProviderId: string, scopePrefix?: string): Promise<number> {
  const rows = scopePrefix
    ? await db
        .selectDistinct({ id: objects.id })
        .from(objects)
        .innerJoin(files, sql`${files.currentVersionId} IS NOT NULL`)
        .where(and(eq(objects.providerId, fromProviderId), sql`${files.scope} LIKE ${scopePrefix + "%"}`))
    : await db.select({ id: objects.id }).from(objects).where(eq(objects.providerId, fromProviderId));
  return rows.length;
}

async function selectBatch(fromProviderId: string, scopePrefix: string | undefined, cursor: string | undefined) {
  const cursorCondition = cursor ? gt(objects.id, cursor) : undefined;

  if (!scopePrefix) {
    return db
      .select()
      .from(objects)
      .where(and(eq(objects.providerId, fromProviderId), cursorCondition))
      .orderBy(asc(objects.id))
      .limit(BATCH_SIZE);
  }

  // Scope lives on `files`, not `objects` — join through file_versions to find
  // which objects are actually referenced by a file under this scope prefix.
  const rows = await db.execute(sql`
    SELECT DISTINCT o.*
    FROM objects o
    JOIN file_versions fv ON fv.object_id = o.id
    JOIN files f ON f.id = fv.file_id
    WHERE o.provider_id = ${fromProviderId}
      AND f.scope LIKE ${scopePrefix + "%"}
      ${cursor ? sql`AND o.id > ${cursor}` : sql``}
    ORDER BY o.id ASC
    LIMIT ${BATCH_SIZE}
  `);
  return (rows as unknown as { rows: (typeof objects.$inferSelect)[] }).rows ?? [];
}

async function migrateOneObject(
  obj: typeof objects.$inferSelect,
  fromProvider: Awaited<ReturnType<typeof getProvider>>,
  toProvider: Awaited<ReturnType<typeof getProvider>>,
  toProviderId: string,
): Promise<void> {
  // Already migrated (resumed after a partial tick, or dedup'd against a prior object in this same run).
  const existingOnDest = await db
    .select()
    .from(objects)
    .where(and(eq(objects.providerId, toProviderId), eq(objects.sha256, obj.sha256)))
    .limit(1);

  let destObjectId: string;
  if (existingOnDest[0]) {
    destObjectId = existingOnDest[0].id;
    await db
      .update(objects)
      .set({ refCount: existingOnDest[0].refCount + obj.refCount })
      .where(eq(objects.id, existingOnDest[0].id));
  } else {
    const key = objectKeyForSha256(obj.sha256);
    const source = await fromProvider.get(obj.storageKey);
    const bytes = Buffer.from(await new Response(source.body).arrayBuffer());
    const put = await toProvider.put(key, bytes, {
      contentType: source.contentType ?? "application/octet-stream",
      contentLength: bytes.byteLength,
      checksumSha256: obj.sha256,
    });
    if (put.size !== obj.sizeBytes) {
      throw new Error(`Migration verify failed for object ${obj.id}: size mismatch (${put.size} vs ${obj.sizeBytes})`);
    }
    const [created] = await db
      .insert(objects)
      .values({ providerId: toProviderId, storageKey: key, sha256: obj.sha256, sizeBytes: obj.sizeBytes, refCount: obj.refCount })
      .returning();
    destObjectId = created.id;
  }

  // Repoint every file_version pointing at the source object to the destination object.
  await db.execute(sql`UPDATE file_versions SET object_id = ${destObjectId} WHERE object_id = ${obj.id}`);
}
