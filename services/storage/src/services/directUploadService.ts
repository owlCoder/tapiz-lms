/**
 * Direct fallback upload — POST /api/v2/files (multipart/form-data), for
 * small files and service-to-service calls (spec section 6: "PDF servis
 * generiše izveštaj pa ga arhivira"). Same validation chain as the
 * presigned flow, minus the session bookkeeping.
 */
import { randomUUID, createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { files, fileVersions, objects, jobs } from "../db/schema";
import { getProviderIdForScope, getProvider } from "../providers/ProviderRegistry";
import { checkDeclaredType, contentMatchesDeclaredExt, extensionOf } from "./fileTypePolicyService";
import { checkQuotaRollup, applyUsageDelta } from "./quotaService";
import { checkProviderQuota, recordProviderOp, applyProviderStorageDelta } from "./providerUsageService";
import { objectKeyForSha256 } from "./keyBuilder";
import { writeAudit } from "./auditService";
import { FileTypeRejectedError, QuotaExceededError } from "./uploadService";
import type { CompleteUploadResult } from "./uploadService";

export interface DirectUploadInput {
  scope: string;
  folder?: string;
  fileName: string;
  mimeType: string;
  buffer: Buffer;
  actor: string;
  visibility?: "private" | "public";
}

export async function directUpload(input: DirectUploadInput): Promise<CompleteUploadResult> {
  const ext = extensionOf(input.fileName);
  const typeCheck = await checkDeclaredType(input.scope, input.fileName, input.mimeType);
  if (!typeCheck.allowed) throw new FileTypeRejectedError(ext, typeCheck.decidedBy);
  if (!contentMatchesDeclaredExt(ext, input.buffer)) {
    throw new FileTypeRejectedError(ext, typeCheck.decidedBy);
  }

  const quotaCheck = await checkQuotaRollup(input.scope, input.buffer.byteLength);
  if (!quotaCheck.ok) {
    throw new QuotaExceededError(quotaCheck.violatedScope!, quotaCheck.limitBytes!, quotaCheck.usedBytes!, input.buffer.byteLength);
  }

  const sha256 = createHash("sha256").update(input.buffer).digest("hex");
  const providerId = await getProviderIdForScope(input.scope);

  let dedup = false;
  let objectId: string;
  const existingRows = await db.select().from(objects).where(eq(objects.sha256, sha256)).limit(1);
  const existing = existingRows.find((o) => o.providerId === providerId);

  if (existing) {
    dedup = true;
    objectId = existing.id;
    await db.update(objects).set({ refCount: existing.refCount + 1 }).where(eq(objects.id, existing.id));
  } else {
    await checkProviderQuota(providerId, "A", input.buffer.byteLength);
    const provider = await getProvider(providerId);
    const key = objectKeyForSha256(sha256);
    await provider.put(key, input.buffer, {
      contentType: input.mimeType,
      contentLength: input.buffer.byteLength,
      checksumSha256: sha256,
    });
    await recordProviderOp(providerId, "A");
    await applyProviderStorageDelta(providerId, input.buffer.byteLength);
    const [created] = await db
      .insert(objects)
      .values({ providerId, storageKey: key, sha256, sizeBytes: input.buffer.byteLength, refCount: 1 })
      .returning();
    objectId = created.id;
  }

  const fileId = randomUUID();
  const now = new Date();
  await db.insert(files).values({
    id: fileId,
    scope: input.scope,
    folderPath: input.folder ?? "",
    name: input.fileName,
    mimeType: input.mimeType,
    sizeBytes: input.buffer.byteLength,
    visibility: input.visibility ?? "private",
    scanStatus: "pending",
    metadata: {},
    createdBy: input.actor,
    createdAt: now,
    updatedAt: now,
  });

  const [version] = await db
    .insert(fileVersions)
    .values({ fileId, objectId, versionNo: 1, sizeBytes: input.buffer.byteLength, sha256, createdBy: input.actor })
    .returning();

  await db.update(files).set({ currentVersionId: version.id }).where(eq(files.id, fileId));
  await applyUsageDelta(input.scope, input.buffer.byteLength, 1);
  await db.insert(jobs).values({
    kind: "av_scan",
    payload: { fileId, scope: input.scope, storageKey: existing ? existing.storageKey : objectKeyForSha256(sha256) },
    state: "queued",
  });

  await writeAudit({
    actor: input.actor,
    action: "file.upload",
    scope: input.scope,
    fileId,
    detail: { name: input.fileName, size: input.buffer.byteLength, dedup, direct: true },
  });

  return { fileId, name: input.fileName, size: input.buffer.byteLength, version: 1, scanStatus: "pending", dedup };
}
