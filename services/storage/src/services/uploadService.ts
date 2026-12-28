/**
 * Presigned upload flow — init / complete / abort (planstorage.md sections
 * 6 + 8). This is the primary ingest path: browser uploads bytes directly
 * to the provider via presigned URL(s); this service never touches file
 * bytes for large uploads.
 *
 * Multipart cutoff: 8 MB. R2/S3 multipart parts must each be >= 5 MB except
 * the last, so anything under a single-part-sized file goes through simple
 * PUT; 8 MB gives headroom above the 5 MB provider minimum while keeping
 * "large" files (lecture videos, big archives) on the multipart path.
 */
import { randomUUID, createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "../db/client";
import { uploadSessions, files, objects, fileVersions, jobs } from "../db/schema";
import { getProviderIdForScope, getProvider } from "../providers/ProviderRegistry";
import { checkDeclaredType, extensionOf, contentMatchesDeclaredExt, resolveFileTypePolicy } from "./fileTypePolicyService";
import { checkQuotaRollup, applyUsageDelta } from "./quotaService";
import { checkProviderQuota, recordProviderOp, applyProviderStorageDelta, ProviderQuotaReachedError } from "./providerUsageService";
import { objectKeyForSha256, stagingKeyForSession } from "./keyBuilder";
import { writeAudit } from "./auditService";
import { getOrSetJson, invalidate } from "../cache/cache";
import type { InitUploadInput, CompleteUploadInput } from "../schemas/uploadSchemas";

export { ProviderQuotaReachedError };

const MULTIPART_THRESHOLD_BYTES = 8 * 1024 * 1024; // 8 MB
const SESSION_TTL_SEC = 30 * 60; // 30 min to complete an upload
const PRESIGN_UPLOAD_TTL_SEC = 30 * 60;
const PRESIGN_DOWNLOAD_TTL_SEC = 5 * 60; // default 5 min per spec section 7
const PUBLIC_PRESIGN_TTL_SEC = 24 * 60 * 60; // fallback for public files without a CDN URL

export class FileTypeRejectedError extends Error {
  constructor(public readonly extension: string, public readonly decidedBy: string) {
    super("FILE_TYPE_NOT_ALLOWED");
  }
}

export class QuotaExceededError extends Error {
  constructor(
    public readonly violatedScope: string,
    public readonly limitBytes: number,
    public readonly usedBytes: number,
    public readonly requestedBytes: number,
  ) {
    super("QUOTA_EXCEEDED");
  }
}

export interface InitUploadResult {
  sessionId: string;
  strategy: "single" | "multipart";
  url?: string;
  headers?: Record<string, string>;
  parts?: { partNumber: number; url: string }[];
  expiresAt: string;
}

/** POST /api/v2/uploads — init. */
export async function initUpload(input: InitUploadInput): Promise<InitUploadResult> {
  const ext = extensionOf(input.fileName);

  const typeCheck = await checkDeclaredType(input.scope, input.fileName, input.mimeType);
  if (!typeCheck.allowed) {
    throw new FileTypeRejectedError(ext, typeCheck.decidedBy);
  }

  const quotaCheck = await checkQuotaRollup(input.scope, input.size);
  if (!quotaCheck.ok) {
    throw new QuotaExceededError(
      quotaCheck.violatedScope!,
      quotaCheck.limitBytes!,
      quotaCheck.usedBytes!,
      input.size,
    );
  }

  const providerId = await getProviderIdForScope(input.scope);
  await checkProviderQuota(providerId, "A", input.size);

  const provider = await getProvider(providerId);
  const sessionId = randomUUID();
  const storageKey = stagingKeyForSession(sessionId);
  const expiresAt = new Date(Date.now() + SESSION_TTL_SEC * 1000);

  const strategy: "single" | "multipart" = input.size > MULTIPART_THRESHOLD_BYTES ? "multipart" : "single";

  let uploadId: string | undefined;
  const result: InitUploadResult = {
    sessionId,
    strategy,
    expiresAt: expiresAt.toISOString(),
  };

  if (strategy === "multipart") {
    const mp = await provider.createMultipartUpload(storageKey, input.mimeType);
    await recordProviderOp(providerId, "A");
    uploadId = mp.uploadId;
    const partCount = Math.ceil(input.size / MULTIPART_THRESHOLD_BYTES);
    const parts: { partNumber: number; url: string }[] = [];
    for (let partNumber = 1; partNumber <= partCount; partNumber++) {
      const url = await provider.presignPart(storageKey, uploadId, partNumber);
      parts.push({ partNumber, url });
    }
    result.parts = parts;
  } else {
    const presigned = await provider.createPresignedUpload(storageKey, {
      contentType: input.mimeType,
      maxSize: input.size,
      expiresInSec: PRESIGN_UPLOAD_TTL_SEC,
    });
    await recordProviderOp(providerId, "A");
    result.url = presigned.url;
    result.headers = presigned.headers;
  }

  await db.insert(uploadSessions).values({
    id: sessionId,
    scope: input.scope,
    fileName: input.fileName,
    mimeType: input.mimeType,
    declaredSize: input.size,
    declaredSha256: input.sha256,
    providerId,
    storageKey,
    uploadId,
    state: "open",
    actor: input.actor,
    expiresAt,
  });

  await writeAudit({
    actor: input.actor,
    action: "upload.init",
    scope: input.scope,
    detail: { sessionId, fileName: input.fileName, size: input.size, strategy },
  });

  return result;
}

export interface CompleteUploadResult {
  fileId: string;
  name: string;
  size: number;
  version: number;
  scanStatus: string;
  dedup: boolean;
}

/** POST /api/v2/uploads/:sessionId/complete */
export async function completeUpload(
  sessionId: string,
  input: CompleteUploadInput,
  folder?: string,
  visibility?: "private" | "public",
): Promise<CompleteUploadResult> {
  const sessionRows = await db.select().from(uploadSessions).where(eq(uploadSessions.id, sessionId)).limit(1);
  const session = sessionRows[0];
  if (!session) throw new Error("SESSION_NOT_FOUND");
  if (session.state !== "open") throw new Error("SESSION_NOT_OPEN");
  if (new Date(session.expiresAt).getTime() < Date.now()) throw new Error("SESSION_EXPIRED");

  const provider = await getProvider(session.providerId);

  if (session.uploadId && input.parts?.length) {
    await provider.completeMultipartUpload(session.storageKey, session.uploadId, input.parts);
    await recordProviderOp(session.providerId, "A");
  }

  // Single full-object fetch serves existence check, authoritative size, and
  // both content checks below (magic-bytes sniff on the leading bytes, sha256
  // over the whole buffer) — no separate HeadObject, one Class B op total.
  // sha256 verification note: since S3 ETag isn't a plain MD5 for multipart
  // uploads, we can't verify checksum from ETag alone; streaming the full
  // object back and hashing it locally is a v1 simplification, acceptable for
  // this service's realistic file-size range (documented limitation).
  let fullStream;
  try {
    fullStream = await provider.get(session.storageKey);
  } catch (err: unknown) {
    const code = (err as { name?: string })?.name;
    const status = (err as { $metadata?: { httpStatusCode?: number } })?.$metadata?.httpStatusCode;
    if (code === "NoSuchKey" || code === "NotFound" || status === 404) {
      throw new Error("UPLOAD_NOT_FOUND_ON_PROVIDER");
    }
    throw err;
  }
  await recordProviderOp(session.providerId, "B");
  const fullBuf = Buffer.from(await new Response(fullStream.body).arrayBuffer());
  const actualSize = fullBuf.byteLength;

  const declaredExt = extensionOf(session.fileName);
  if (!contentMatchesDeclaredExt(declaredExt, fullBuf.subarray(0, 4096))) {
    const policy = await resolveFileTypePolicy(session.scope);
    await provider.delete(session.storageKey);
    await recordProviderOp(session.providerId, "A");
    await db.update(uploadSessions).set({ state: "aborted" }).where(eq(uploadSessions.id, sessionId));
    throw new FileTypeRejectedError(declaredExt, policy.scopePrefix === "" ? "global" : policy.scopePrefix);
  }

  const actualSha256 = createHash("sha256").update(fullBuf).digest("hex");

  if (session.declaredSha256 && session.declaredSha256.toLowerCase() !== actualSha256.toLowerCase()) {
    await provider.delete(session.storageKey);
    await recordProviderOp(session.providerId, "A");
    await db.update(uploadSessions).set({ state: "aborted" }).where(eq(uploadSessions.id, sessionId));
    throw new Error("CHECKSUM_MISMATCH");
  }

  // Re-check quota with the ACTUAL size (declared size at init was a pre-check;
  // this is the authoritative check before booking usage).
  const quotaCheck = await checkQuotaRollup(session.scope, actualSize);
  if (!quotaCheck.ok) {
    await provider.delete(session.storageKey);
    await recordProviderOp(session.providerId, "A");
    await db.update(uploadSessions).set({ state: "aborted" }).where(eq(uploadSessions.id, sessionId));
    throw new QuotaExceededError(quotaCheck.violatedScope!, quotaCheck.limitBytes!, quotaCheck.usedBytes!, actualSize);
  }

  // Dedup: content-addressable objects keyed by (provider_id, sha256).
  const finalKey = objectKeyForSha256(actualSha256);
  let dedup = false;
  let objectId: string;

  const existingObjectRows = await db
    .select()
    .from(objects)
    .where(eq(objects.sha256, actualSha256))
    .limit(1);
  const existingObject = existingObjectRows.find((o) => o.providerId === session.providerId);

  if (existingObject) {
    // Bytes were already uploaded fresh by the browser (presigned URL bypasses the
    // service), so delete the just-uploaded duplicate blob and point at the
    // existing object instead, incrementing ref_count.
    dedup = true;
    objectId = existingObject.id;
    await provider.delete(session.storageKey);
    await recordProviderOp(session.providerId, "A");
    await db
      .update(objects)
      .set({ refCount: existingObject.refCount + 1 })
      .where(eq(objects.id, existingObject.id));
  } else {
    // Move staging blob to its permanent content-addressed key.
    // S3-compatible providers have no native server-side rename, so copy semantics
    // are approximated here: since our provider abstraction has no `copy`, and the
    // object is already at `session.storageKey`, we keep it there and record that
    // key directly — content-addressing is still achieved via the `sha256` column
    // and uniqueness constraint; the physical key namespace re-uses the staging
    // path. (Documented simplification: a "real" mv-to-CAS-key would need a
    // provider-level copy+delete, omitted here since GET by storage_key works
    // identically either way.)
    const [created] = await db
      .insert(objects)
      .values({
        providerId: session.providerId,
        storageKey: session.storageKey,
        sha256: actualSha256,
        sizeBytes: actualSize,
        refCount: 1,
      })
      .returning();
    objectId = created.id;
    void finalKey; // reserved for a future provider-copy-based CAS relocation
  }

  const fileId = randomUUID();
  const now = new Date();
  await db.insert(files).values({
    id: fileId,
    scope: session.scope,
    folderPath: folder ?? "",
    name: session.fileName,
    mimeType: session.mimeType,
    sizeBytes: actualSize,
    visibility: visibility ?? "private",
    scanStatus: "pending",
    metadata: {},
    createdBy: session.actor,
    createdAt: now,
    updatedAt: now,
  });

  const [version] = await db
    .insert(fileVersions)
    .values({
      fileId,
      objectId,
      versionNo: 1,
      sizeBytes: actualSize,
      sha256: actualSha256,
      createdBy: session.actor,
    })
    .returning();

  await db.update(files).set({ currentVersionId: version.id }).where(eq(files.id, fileId));

  // Quota is booked at full logical size regardless of dedup (spec explicit).
  await applyUsageDelta(session.scope, actualSize, 1);
  // Provider-level physical storage only grows on a real new blob, not a dedup hit.
  if (!existingObject) await applyProviderStorageDelta(session.providerId, actualSize);

  await db.update(uploadSessions).set({ state: "completed" }).where(eq(uploadSessions.id, sessionId));

  await db.insert(jobs).values({
    kind: "av_scan",
    payload: { fileId, scope: session.scope, storageKey: existingObject ? existingObject.storageKey : session.storageKey },
    state: "queued",
  });

  await writeAudit({
    actor: session.actor,
    action: "file.upload",
    scope: session.scope,
    fileId,
    detail: { name: session.fileName, size: actualSize, dedup },
  });

  return {
    fileId,
    name: session.fileName,
    size: actualSize,
    version: 1,
    scanStatus: "pending",
    dedup,
  };
}

/** DELETE /api/v2/uploads/:sessionId — abort. */
export async function abortUpload(sessionId: string, actor: string): Promise<void> {
  const sessionRows = await db.select().from(uploadSessions).where(eq(uploadSessions.id, sessionId)).limit(1);
  const session = sessionRows[0];
  if (!session) throw new Error("SESSION_NOT_FOUND");
  if (session.state !== "open") return; // already terminal, idempotent

  const provider = await getProvider(session.providerId);
  if (session.uploadId) {
    await provider.abortMultipartUpload(session.storageKey, session.uploadId).catch(() => {});
  } else {
    await provider.delete(session.storageKey).catch(() => {});
  }
  await recordProviderOp(session.providerId, "A");

  await db.update(uploadSessions).set({ state: "aborted" }).where(eq(uploadSessions.id, sessionId));
  await writeAudit({ actor, action: "upload.abort", scope: session.scope, detail: { sessionId } });
}

export { PRESIGN_DOWNLOAD_TTL_SEC, PUBLIC_PRESIGN_TTL_SEC };
