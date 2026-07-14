/**
 * Jobs outbox tick — dispatches queued `jobs` rows by `kind`. Vercel
 * serverless has no persistent worker, so this is invoked by an external
 * cron (Vercel Cron / GitHub Actions) hitting `POST /internal/jobs/tick`,
 * same pattern as LMS attendance flush (spec section 10).
 *
 * `session_gc` is the only kind required to be fully real for phase 1 (spec
 * risk #4 — abandoned multipart sessions orphan blobs on the provider).
 * `av_scan`/`replicate`/`provider_migrate` are documented stubs (no
 * scanner/replica-target/full-migration-executor wired yet); `lifecycle`
 * and `purge` are real.
 */
import { and, eq, lt, sql } from "drizzle-orm";
import { db } from "../db/client";
import { jobs, uploadSessions, files, fileVersions, lifecyclePolicies, retentionPolicies, storageUsage, auditLog } from "../db/schema";
import { getProvider } from "../providers/ProviderRegistry";
import { hardDeleteFile, decrementObjectRef } from "./filesService";
import { applyUsageDelta } from "./quotaService";
import { setProviderStorageBytes } from "./providerUsageService";
import { writeAudit } from "./auditService";
import { runProviderMigrationBatch, MigrationIncompleteError, type ProviderMigrateJobPayload } from "./providerMigrationService";

export interface TickResult {
  processed: number;
  byKind: Record<string, number>;
  errors: number;
}

const MAX_JOBS_PER_TICK = 50;
const MAX_ATTEMPTS = 5;

/** Audit log retention — append-only log rows older than this are purged (not user data, just history). */
const AUDIT_LOG_RETENTION_DAYS = 30;

export async function tickJobs(): Promise<TickResult> {
  const result: TickResult = { processed: 0, byKind: {}, errors: 0 };

  // Reconciliation runs as a direct pass on every tick rather than a queued job row —
  // spec's jobs.kind enum doesn't list 'reconcile'; running it inline keeps drift bounded
  // to the cron interval without needing a self-requeuing job kind. See reconcileUsage().
  await reconcileUsage().catch((err) => console.error("[Storage] reconcile pass failed:", err));

  await gcExpiredSessions().catch((err) => {
    console.error("[Storage] session_gc pass failed:", err);
    result.errors++;
  });

  await purgeOldAuditLog().catch((err) => console.error("[Storage] audit log purge pass failed:", err));

  const queued = await db
    .select()
    .from(jobs)
    .where(and(eq(jobs.state, "queued"), lt(jobs.runAfter, new Date())))
    .limit(MAX_JOBS_PER_TICK);

  for (const job of queued) {
    result.byKind[job.kind] = (result.byKind[job.kind] ?? 0) + 1;
    try {
      await dispatchJob(job.id, job.kind, job.payload as Record<string, unknown>);
      await db.update(jobs).set({ state: "done" }).where(eq(jobs.id, job.id));
      result.processed++;
    } catch (err) {
      if (err instanceof MigrationIncompleteError) {
        // Not a failure — one batch of a multi-tick migration finished. Re-queue for the
        // next tick immediately, without touching `attempts`/backoff (that's for real errors).
        await db.update(jobs).set({ runAfter: new Date(), lastError: null }).where(eq(jobs.id, job.id));
        result.processed++;
        continue;
      }
      const attempts = job.attempts + 1;
      const nextState = attempts >= MAX_ATTEMPTS ? "failed" : "queued";
      const nextRunAfter = new Date(Date.now() + Math.min(2 ** attempts, 60) * 1000);
      await db
        .update(jobs)
        .set({
          state: nextState,
          attempts,
          lastError: err instanceof Error ? err.message : String(err),
          runAfter: nextRunAfter,
        })
        .where(eq(jobs.id, job.id));
      result.errors++;
    }
  }

  return result;
}

async function dispatchJob(jobId: number, kind: string, payload: Record<string, unknown>): Promise<void> {
  switch (kind) {
    case "av_scan":
      // Stub: no scanner wired yet (spec section 7 — hook-ready, scanner enabled later).
      // Would call an external ClamAV endpoint here if AV_SCANNER_URL were configured.
      console.log("[Storage] av_scan job (stub, no scanner configured):", payload);
      return;
    case "lifecycle":
      return runLifecyclePass();
    case "purge":
      return runPurgePass();
    case "replicate":
      // Stub: B2 replica target not configured in this environment.
      console.log("[Storage] replicate job (stub, no replica target configured):", payload);
      return;
    case "provider_migrate":
      return runProviderMigrationBatch(jobId, payload as unknown as ProviderMigrateJobPayload);
    case "session_gc":
      await gcExpiredSessions();
      return;
    default:
      throw new Error(`Unknown job kind: ${kind}`);
  }
}

/** Real: aborts multipart uploads + deletes orphaned provider blobs for expired sessions. */
export async function gcExpiredSessions(): Promise<number> {
  const expired = await db
    .select()
    .from(uploadSessions)
    .where(and(eq(uploadSessions.state, "open"), lt(uploadSessions.expiresAt, new Date())));

  for (const session of expired) {
    try {
      const provider = await getProvider(session.providerId);
      if (session.uploadId) {
        await provider.abortMultipartUpload(session.storageKey, session.uploadId).catch(() => {});
      } else {
        await provider.delete(session.storageKey).catch(() => {});
      }
      await db.update(uploadSessions).set({ state: "expired" }).where(eq(uploadSessions.id, session.id));
      await writeAudit({ actor: "system:session_gc", action: "upload.session_gc", scope: session.scope, detail: { sessionId: session.id } });
    } catch (err) {
      console.error(`[Storage] session_gc failed for session ${session.id}:`, err);
    }
  }
  return expired.length;
}

/** Real: recomputes storage_usage from files, correcting drift (spec section 2 + 11). */
export async function reconcileUsage(): Promise<void> {
  const rows = await db.execute(sql`
    SELECT scope, COALESCE(SUM(size_bytes), 0)::bigint AS used_bytes, COUNT(*)::bigint AS file_count
    FROM files
    WHERE deleted_at IS NULL
    GROUP BY scope
  `);

  const computed = (rows as unknown as { rows: { scope: string; used_bytes: string; file_count: string }[] }).rows ?? [];

  for (const row of computed) {
    await db
      .insert(storageUsage)
      .values({ scope: row.scope, usedBytes: Number(row.used_bytes), fileCount: Number(row.file_count), reconciledAt: new Date() })
      .onConflictDoUpdate({
        target: storageUsage.scope,
        set: { usedBytes: Number(row.used_bytes), fileCount: Number(row.file_count), reconciledAt: new Date() },
      });
  }

  // Provider-level storage gauge — corrects drift from the incremental delta applied on
  // each upload (dedup/failed-cleanup edge cases can't always keep that counter exact).
  const providerRows = await db.execute(sql`
    SELECT provider_id, COALESCE(SUM(size_bytes), 0)::bigint AS total_bytes
    FROM objects
    GROUP BY provider_id
  `);
  const providerComputed = (providerRows as unknown as { rows: { provider_id: string; total_bytes: string }[] }).rows ?? [];
  for (const row of providerComputed) {
    await setProviderStorageBytes(row.provider_id, Number(row.total_bytes));
  }
}

/** Real: evaluates lifecycle_policies rules, applies actions through the same delete path (audited). */
async function runLifecyclePass(): Promise<void> {
  const policies = await db.select().from(lifecyclePolicies).where(eq(lifecyclePolicies.enabled, true));

  for (const policy of policies) {
    const rule = policy.rule as { type: string; days?: number; maxVersions?: number; afterDays?: number };
    const scopeCondition = policy.scopePrefix ? sql`scope LIKE ${policy.scopePrefix + "%"}` : sql`true`;

    // No trash bin — every file auto-expires `rule.days` after upload (default
    // policy: DEFAULT_PURGE_AFTER_DAYS/365, tied to the academic-year cycle),
    // regardless of whether anyone ever deleted it. Deletes permanently and
    // immediately, same as a user-initiated delete (filesRoute.ts).
    if (rule.type === "expire_after_days" && rule.days) {
      const cutoff = new Date(Date.now() - rule.days * 24 * 60 * 60 * 1000);
      const candidates = await db
        .select()
        .from(files)
        .where(and(sql`${files.deletedAt} IS NULL`, lt(files.createdAt, cutoff), scopeCondition));
      for (const file of candidates) {
        if (await isUnderRetention(file.scope)) continue; // retention wins over lifecycle
        await hardDeleteFile(file.id, "system:lifecycle").catch((err) =>
          console.error(`[Storage] lifecycle expire_after_days failed for file ${file.id}:`, err),
        );
      }
    }

    if (rule.type === "purge_deleted" && rule.afterDays) {
      // Dead in practice — no code path sets files.deletedAt anymore (no soft
      // delete). Left as a no-op for schema/API compat, not removed.
      continue;
    }

    if (rule.type === "max_versions" && rule.maxVersions) {
      const candidates = await db
        .select({ fileId: files.id, scope: files.scope })
        .from(files)
        .where(and(sql`${files.deletedAt} IS NULL`, scopeCondition));
      for (const { fileId, scope } of candidates) {
        if (await isUnderRetention(scope)) continue;
        const versions = await db
          .select()
          .from(fileVersions)
          .where(eq(fileVersions.fileId, fileId))
          .orderBy(sql`version_no DESC`);
        const excess = versions.slice(rule.maxVersions);
        for (const version of excess) {
          await decrementObjectRef(version.objectId);
          await db.delete(fileVersions).where(eq(fileVersions.id, version.id));
        }
      }
    }
  }
}

async function isUnderRetention(scope: string): Promise<boolean> {
  const segments = scope.split("/").filter(Boolean);
  const prefixes: string[] = [""];
  for (let i = 1; i <= segments.length; i++) prefixes.push(segments.slice(0, i).join("/"));
  const rows = await db.select().from(retentionPolicies).where(sql`scope_prefix = ANY(${prefixes})`);
  const now = Date.now();
  return rows.some((r) => r.legalHold && (!r.expiresAt || new Date(r.expiresAt).getTime() > now));
}

/** Real: deletes audit_log rows older than the retention window — history, not user data, so no legal-hold check applies. */
async function purgeOldAuditLog(): Promise<void> {
  const cutoff = new Date(Date.now() - AUDIT_LOG_RETENTION_DAYS * 24 * 60 * 60 * 1000);
  await db.delete(auditLog).where(lt(auditLog.ts, cutoff));
}

/**
 * Physically deletes objects past purge_after where not under legal hold.
 * Effectively a no-op now — no code path sets `files.deletedAt`/`purgeAfter`
 * anymore (delete is permanent immediately, see filesRoute.ts). Kept as a
 * safety net for the `purge` job kind rather than removed.
 */
async function runPurgePass(): Promise<void> {
  const candidates = await db
    .select()
    .from(files)
    .where(and(sql`${files.deletedAt} IS NOT NULL`, lt(files.purgeAfter, new Date())));

  for (const file of candidates) {
    if (await isUnderRetention(file.scope)) continue;
    try {
      await hardDeleteFile(file.id, "system:purge");
    } catch (err) {
      console.error(`[Storage] purge failed for file ${file.id}:`, err);
    }
  }
}
