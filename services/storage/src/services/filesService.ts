/**
 * Files service — metadata CRUD, listing/search, download URLs, content
 * proxy, hard delete (no trash bin), versions. Backs the `/api/v2/files/*`
 * REST surface (planstorage.md section 8).
 */
import { and, desc, eq, ilike, inArray, isNull, isNotNull, like, lt } from "drizzle-orm";
import { db } from "../db/client";
import { files, fileVersions, fileTags, objects, retentionPolicies } from "../db/schema";
import { getProvider } from "../providers/ProviderRegistry";
import { applyUsageDelta } from "./quotaService";
import { checkProviderQuota, recordProviderOp } from "./providerUsageService";
import { writeAudit } from "./auditService";
import { PRESIGN_DOWNLOAD_TTL_SEC, PUBLIC_PRESIGN_TTL_SEC } from "./uploadService";
import type { ListFilesQuery, PatchFileInput } from "../schemas/uploadSchemas";

export const DEFAULT_PURGE_AFTER_DAYS = 365;

export class FileNotFoundError extends Error {
  constructor() {
    super("FILE_NOT_FOUND");
  }
}

export class LegalHoldError extends Error {
  constructor() {
    super("LOCKED_LEGAL_HOLD");
  }
}

/**
 * `expectedScope` is the scope the caller claims to be operating in (data
 * plane callers authenticate with one secret shared across every tenant, so
 * this is the only per-request tenant boundary this service enforces — see
 * the file-scoped-ops security review). A match means `expectedScope` is
 * `file.scope` itself or an ancestor of it in the same '/'-segment hierarchy
 * used by quotas/file-type-policies (so a caller scoped to a faculty can
 * still reach files scoped to one of its subjects). Mismatch throws
 * `FileNotFoundError` (404), never a distinct 403 — do not leak whether a
 * file exists to a caller outside its scope.
 */
export function scopeMatches(expectedScope: string, fileScope: string): boolean {
  if (expectedScope === fileScope) return true;
  return fileScope.startsWith(`${expectedScope}/`);
}

async function getFileOrThrow(fileId: string, expectedScope?: string) {
  const rows = await db.select().from(files).where(eq(files.id, fileId)).limit(1);
  const file = rows[0];
  if (!file) throw new FileNotFoundError();
  if (expectedScope !== undefined && !scopeMatches(expectedScope, file.scope)) throw new FileNotFoundError();
  return file;
}

async function isUnderLegalHold(scope: string): Promise<boolean> {
  const segments = scope.split("/").filter(Boolean);
  const prefixes: string[] = [""];
  for (let i = 1; i <= segments.length; i++) prefixes.push(segments.slice(0, i).join("/"));
  const rows = await db.select().from(retentionPolicies).where(inArray(retentionPolicies.scopePrefix, prefixes));
  const now = Date.now();
  return rows.some((r) => r.legalHold && (!r.expiresAt || new Date(r.expiresAt).getTime() > now));
}

export async function getFileMetadata(fileId: string, expectedScope?: string) {
  return getFileOrThrow(fileId, expectedScope);
}

export async function getDownloadUrl(fileId: string, expectedScope?: string): Promise<{ url: string; expiresAt: string }> {
  const file = await getFileOrThrow(fileId, expectedScope);
  if (!file.currentVersionId) throw new FileNotFoundError();

  const versionRows = await db.select().from(fileVersions).where(eq(fileVersions.id, file.currentVersionId)).limit(1);
  const version = versionRows[0];
  if (!version) throw new FileNotFoundError();

  const objectRows = await db.select().from(objects).where(eq(objects.id, version.objectId)).limit(1);
  const object = objectRows[0];
  if (!object) throw new FileNotFoundError();

  await checkProviderQuota(object.providerId, "B");
  const provider = await getProvider(object.providerId);
  const ttl = file.visibility === "public" ? PUBLIC_PRESIGN_TTL_SEC : PRESIGN_DOWNLOAD_TTL_SEC;
  const url = await provider.createPresignedDownload(object.storageKey, {
    expiresInSec: ttl,
    fileName: file.name,
    disposition: "attachment",
  });
  await recordProviderOp(object.providerId, "B");
  return { url, expiresAt: new Date(Date.now() + ttl * 1000).toISOString() };
}

export async function getFileContentStream(fileId: string, expectedScope?: string) {
  const file = await getFileOrThrow(fileId, expectedScope);
  if (!file.currentVersionId) throw new FileNotFoundError();
  const versionRows = await db.select().from(fileVersions).where(eq(fileVersions.id, file.currentVersionId)).limit(1);
  const version = versionRows[0];
  if (!version) throw new FileNotFoundError();
  const objectRows = await db.select().from(objects).where(eq(objects.id, version.objectId)).limit(1);
  const object = objectRows[0];
  if (!object) throw new FileNotFoundError();

  await checkProviderQuota(object.providerId, "B");
  const provider = await getProvider(object.providerId);
  const stream = await provider.get(object.storageKey);
  await recordProviderOp(object.providerId, "B");
  return { stream, file };
}

export async function listFiles(query: ListFilesQuery) {
  const conditions = [eq(files.scope, query.scope)];
  conditions.push(query.deleted ? isNotNull(files.deletedAt) : isNull(files.deletedAt));
  if (query.folder) conditions.push(like(files.folderPath, `${query.folder}%`));
  if (query.q) conditions.push(ilike(files.name, `%${query.q}%`));

  let fileIdsWithTag: string[] | null = null;
  if (query.tag) {
    const tagRows = await db.select({ fileId: fileTags.fileId }).from(fileTags).where(eq(fileTags.tag, query.tag));
    fileIdsWithTag = tagRows.map((r) => r.fileId);
    if (fileIdsWithTag.length === 0) return { items: [], nextCursor: null };
    conditions.push(inArray(files.id, fileIdsWithTag));
  }

  if (query.cursor) {
    conditions.push(lt(files.createdAt, new Date(query.cursor)));
  }

  const rows = await db
    .select()
    .from(files)
    .where(and(...conditions))
    .orderBy(desc(files.createdAt))
    .limit(query.limit + 1);

  const hasMore = rows.length > query.limit;
  const items = rows.slice(0, query.limit);
  const nextCursor = hasMore ? items[items.length - 1]?.createdAt.toISOString() ?? null : null;

  return { items, nextCursor };
}

export async function patchFile(fileId: string, actor: string, input: PatchFileInput, expectedScope?: string) {
  const file = await getFileOrThrow(fileId, expectedScope);
  const updates: Partial<typeof files.$inferInsert> = { updatedAt: new Date() };

  if (input.name !== undefined) updates.name = input.name;
  if (input.visibility !== undefined) updates.visibility = input.visibility;
  if (input.folderPath !== undefined) updates.folderPath = input.folderPath;
  if (input.metadata !== undefined) {
    // Merge semantics: new keys overlay existing metadata rather than replacing wholesale —
    // callers patching one custom key shouldn't wipe unrelated keys another caller set.
    updates.metadata = { ...(file.metadata as Record<string, unknown>), ...input.metadata };
  }

  await db.update(files).set(updates).where(eq(files.id, fileId));

  if (input.addTags?.length) {
    await db
      .insert(fileTags)
      .values(input.addTags.map((tag) => ({ fileId, tag })))
      .onConflictDoNothing();
  }
  if (input.removeTags?.length) {
    await db.delete(fileTags).where(and(eq(fileTags.fileId, fileId), inArray(fileTags.tag, input.removeTags)));
  }

  await writeAudit({ actor, action: "file.patch", scope: file.scope, fileId, detail: input as Record<string, unknown> });
  return getFileOrThrow(fileId);
}

/**
 * DELETE /api/v2/files/:id — permanent immediately. No trash bin: user-
 * initiated delete has no soft-delete/restore window (decided 2026-07-13 —
 * see filesRoute.ts comment). Still retention-checked: a file under legal
 * hold cannot be deleted at all.
 */
export async function hardDeleteFile(fileId: string, actor: string, expectedScope?: string): Promise<void> {
  const file = await getFileOrThrow(fileId, expectedScope);
  if (await isUnderLegalHold(file.scope)) throw new LegalHoldError();

  const versions = await db.select().from(fileVersions).where(eq(fileVersions.fileId, fileId));

  if (!file.deletedAt) {
    await applyUsageDelta(file.scope, -file.sizeBytes, -1);
  }

  // Delete the file row first (cascades file_versions/file_tags) — objects rows
  // are only dropped after nothing references them anymore, otherwise
  // decrementObjectRef's DELETE FROM objects violates the file_versions FK.
  await db.delete(files).where(eq(files.id, fileId));

  for (const version of versions) {
    await decrementObjectRef(version.objectId);
  }

  await writeAudit({ actor, action: "file.delete.hard", scope: file.scope, fileId, detail: {} });
}

export async function decrementObjectRef(objectId: string): Promise<void> {
  const rows = await db.select().from(objects).where(eq(objects.id, objectId)).limit(1);
  const object = rows[0];
  if (!object) return;

  if (object.refCount <= 1) {
    const provider = await getProvider(object.providerId);
    await provider.delete(object.storageKey).catch((err) => {
      console.error(`[Storage] Failed to delete provider blob for object ${objectId}:`, err);
    });
    await db.delete(objects).where(eq(objects.id, objectId));
  } else {
    await db.update(objects).set({ refCount: object.refCount - 1 }).where(eq(objects.id, objectId));
  }
}

export async function listVersions(fileId: string, expectedScope?: string) {
  await getFileOrThrow(fileId, expectedScope);
  return db.select().from(fileVersions).where(eq(fileVersions.fileId, fileId)).orderBy(desc(fileVersions.versionNo));
}

export async function restoreVersion(fileId: string, versionId: string, actor: string, expectedScope?: string): Promise<void> {
  const file = await getFileOrThrow(fileId, expectedScope);
  const versionRows = await db
    .select()
    .from(fileVersions)
    .where(and(eq(fileVersions.id, versionId), eq(fileVersions.fileId, fileId)))
    .limit(1);
  const version = versionRows[0];
  if (!version) throw new FileNotFoundError();

  const sizeDelta = version.sizeBytes - file.sizeBytes;
  await db
    .update(files)
    .set({ currentVersionId: version.id, sizeBytes: version.sizeBytes, updatedAt: new Date() })
    .where(eq(files.id, fileId));
  if (sizeDelta !== 0) await applyUsageDelta(file.scope, sizeDelta, 0);

  await writeAudit({ actor, action: "file.version.restore", scope: file.scope, fileId, detail: { versionId, versionNo: version.versionNo } });
}
