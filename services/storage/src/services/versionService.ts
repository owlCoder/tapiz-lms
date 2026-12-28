/**
 * New file version — POST /api/v2/files/:id/versions.
 *
 * Judgment call (documented per task instructions): implemented as a direct
 * multipart/form-data upload through the service (like the `POST
 * /api/v2/files` fallback), NOT a second presigned session. Rationale: new
 * versions are typically small incremental edits (a corrected PDF, a
 * re-exported slide deck) uploaded from an already-open document in the UI,
 * where the presigned round-trip's main benefit (bypassing serverless body
 * limits for huge first-time uploads) matters less. This keeps the version
 * endpoint's request shape simple (one call, not init+PUT+complete) and
 * reuses the exact same type-policy/quota/checksum/dedup pipeline as the
 * direct-upload fallback path, so nothing is duplicated.
 */
import { randomUUID, createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { files, fileVersions, objects } from "../db/schema";
import { getProviderIdForScope, getProvider } from "../providers/ProviderRegistry";
import { checkDeclaredType, contentMatchesDeclaredExt, extensionOf } from "./fileTypePolicyService";
import { checkQuotaRollup, applyUsageDelta } from "./quotaService";
import { objectKeyForSha256 } from "./keyBuilder";
import { writeAudit } from "./auditService";
import { FileNotFoundError, scopeMatches } from "./filesService";

export interface NewVersionResult {
  fileId: string;
  versionId: string;
  versionNo: number;
  size: number;
  dedup: boolean;
}

export async function createNewVersion(
  fileId: string,
  buffer: Buffer,
  mimeType: string,
  actor: string,
  expectedScope?: string,
): Promise<NewVersionResult> {
  const fileRows = await db.select().from(files).where(eq(files.id, fileId)).limit(1);
  const file = fileRows[0];
  if (!file) throw new FileNotFoundError();
  if (expectedScope !== undefined && !scopeMatches(expectedScope, file.scope)) throw new FileNotFoundError();

  const ext = extensionOf(file.name);
  const typeCheck = await checkDeclaredType(file.scope, file.name, mimeType);
  if (!typeCheck.allowed) {
    const err = new Error("FILE_TYPE_NOT_ALLOWED") as Error & { extension?: string; decidedBy?: string };
    err.extension = ext;
    err.decidedBy = typeCheck.decidedBy;
    throw err;
  }
  if (!contentMatchesDeclaredExt(ext, buffer)) {
    const err = new Error("FILE_TYPE_NOT_ALLOWED") as Error & { extension?: string; decidedBy?: string };
    err.extension = ext;
    err.decidedBy = typeCheck.decidedBy;
    throw err;
  }

  const quotaCheck = await checkQuotaRollup(file.scope, buffer.byteLength);
  if (!quotaCheck.ok) {
    const err = new Error("QUOTA_EXCEEDED") as Error & {
      violatedScope?: string;
      limitBytes?: number;
      usedBytes?: number;
      requestedBytes?: number;
    };
    err.violatedScope = quotaCheck.violatedScope;
    err.limitBytes = quotaCheck.limitBytes;
    err.usedBytes = quotaCheck.usedBytes;
    err.requestedBytes = buffer.byteLength;
    throw err;
  }

  const sha256 = createHash("sha256").update(buffer).digest("hex");
  const providerId = await getProviderIdForScope(file.scope);
  const provider = await getProvider(providerId);

  let dedup = false;
  let objectId: string;
  const existingRows = await db.select().from(objects).where(eq(objects.sha256, sha256)).limit(1);
  const existing = existingRows.find((o) => o.providerId === providerId);

  if (existing) {
    dedup = true;
    objectId = existing.id;
    await db.update(objects).set({ refCount: existing.refCount + 1 }).where(eq(objects.id, existing.id));
  } else {
    const key = objectKeyForSha256(sha256);
    await provider.put(key, buffer, { contentType: mimeType, contentLength: buffer.byteLength, checksumSha256: sha256 });
    const [created] = await db
      .insert(objects)
      .values({ providerId, storageKey: key, sha256, sizeBytes: buffer.byteLength, refCount: 1 })
      .returning();
    objectId = created.id;
  }

  const existingVersions = await db.select().from(fileVersions).where(eq(fileVersions.fileId, fileId));
  const nextVersionNo = Math.max(0, ...existingVersions.map((v) => v.versionNo)) + 1;

  const [version] = await db
    .insert(fileVersions)
    .values({
      fileId,
      objectId,
      versionNo: nextVersionNo,
      sizeBytes: buffer.byteLength,
      sha256,
      createdBy: actor,
    })
    .returning();

  const sizeDelta = buffer.byteLength - file.sizeBytes;
  await db
    .update(files)
    .set({ currentVersionId: version.id, sizeBytes: buffer.byteLength, updatedAt: new Date(), scanStatus: "pending" })
    .where(eq(files.id, fileId));
  if (sizeDelta !== 0) await applyUsageDelta(file.scope, sizeDelta, 0);

  await writeAudit({
    actor,
    action: "file.version.create",
    scope: file.scope,
    fileId,
    detail: { versionNo: nextVersionNo, size: buffer.byteLength, dedup },
  });

  return { fileId, versionId: version.id, versionNo: nextVersionNo, size: buffer.byteLength, dedup };
}
