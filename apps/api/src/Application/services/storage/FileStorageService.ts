import { createHash, randomUUID } from "node:crypto";
import type {
  ConditionalDownloadResult, IFileStorageProvider, StoredFileListResult, UploadResult,
} from "../../../Domain/ports/IFileStorageProvider";
import type { IObjectStore } from "../../../Domain/ports/IObjectStore";
import type { IStorageAccountUsage } from "../../../Domain/ports/IStorageAccountUsage";
import type { ILogger } from "../../../Domain/ports/ILogger";
import { FileStorageDisabledError, StorageFileNotFoundError, StorageRefusedError } from "../../../Domain/ports/fileStorageErrors";
import type { IStorageFileRepository, NewStorageFile } from "../../../Domain/repositories/storage/IStorageFileRepository";
import type { IStorageRulesRepository } from "../../../Domain/repositories/storage/IStorageRulesRepository";
import type { IStorageUsageRepository, StorageOperationClass } from "../../../Domain/repositories/storage/IStorageUsageRepository";
import type { StorageFileWithObject } from "../../../Domain/dto/storage/storageDtos";
import { getOrSet } from "../../../Infrastructure/cache/cacheHelper";
import { cacheKey } from "../../../shared/cacheKey";
import type { Result } from "../../../shared/result";
import {
  DEFAULT_FILE_TYPES, attachmentDisposition, currentPeriod, effectiveLimits, isAllowedFile, isInScope, scopeChain,
} from "./storageRules";

const PRIVATE_URL_TTL_SECONDS = 5 * 60;
const PUBLIC_URL_TTL_SECONDS = 24 * 60 * 60;
const DEFAULT_LIST_LIMIT = 50;

/** The port reports failures by throwing; the repository has already logged the cause. */
function must<T>(result: Result<T>): T {
  if (!result.ok) throw new Error(`File storage query failed: ${result.error.code}`);
  return result.value;
}

/**
 * Files in an S3-compatible bucket, described in the LMS database. `scope` is a tenant path
 * (`lms/faculty:42/subject:301`): a file is reached only with its own scope or one above it.
 * Identical content is stored once.
 */
export class FileStorageService implements IFileStorageProvider {
  constructor(
    private readonly files: IStorageFileRepository,
    private readonly rules: IStorageRulesRepository,
    private readonly usage: IStorageUsageRepository,
    /** `null` while file storage is switched off or not configured. */
    private readonly objectStore: IObjectStore | null,
    private readonly logger: ILogger,
    /** The provider's own figures for the whole account, when set up. */
    private readonly account: IStorageAccountUsage | null = null,
  ) {}

  get disabled(): boolean {
    return this.objectStore === null;
  }

  async upload(
    fileName: string,
    mimeType: string,
    buffer: Buffer,
    scope: string,
    actor: string,
    folderPath = "",
    isPublic = false,
  ): Promise<UploadResult> {
    const store = this.store();
    await this.assertTypeAllowed(scope, fileName, mimeType, buffer);
    await this.assertWithinQuotas(scope, buffer.byteLength);

    const sha256 = createHash("sha256").update(buffer).digest("hex");
    const file: NewStorageFile = {
      id: randomUUID(),
      scope,
      folderPath,
      // The column holds 255 characters; keep the end, which has the extension.
      name: fileName.slice(-255),
      mimeType,
      sizeBytes: buffer.byteLength,
      visibility: isPublic ? "public" : "private",
      createdBy: actor,
    };
    const reused = must(await this.files.objectExists(sha256)) && must(await this.files.addToExistingObject(sha256, file));
    const deduplicated = reused || !(await this.storeNewObject(store, sha256, buffer, file));

    await this.usage.writeAudit({
      actor, action: "file.upload", scope, fileId: file.id,
      detail: { name: file.name, size: file.sizeBytes, dedup: deduplicated },
    });
    return { fileId: file.id, fileName, mimeType, size: buffer.byteLength };
  }

  async list(
    scope: string,
    options: { folderPath?: string; cursor?: string; limit?: number; descendants?: boolean } = {},
  ): Promise<StoredFileListResult> {
    this.store();
    const page = must(await this.files.list({
      scope,
      descendants: options.descendants ?? false,
      folderPrefix: options.folderPath,
      cursor: options.cursor,
      limit: options.limit ?? DEFAULT_LIST_LIMIT,
    }));
    return {
      items: page.items.map((file) => ({
        fileId: file.id,
        folderPath: file.folderPath,
        name: file.name,
        mimeType: file.mimeType,
        sizeBytes: file.sizeBytes,
        createdBy: file.createdBy,
        createdAt: file.createdAt.toISOString(),
      })),
      nextCursor: page.nextCursor,
    };
  }

  async updateFolderPath(fileId: string, scope: string, folderPath: string, actor: string): Promise<void> {
    this.store();
    const file = await this.find(fileId, scope);
    must(await this.files.updateFolderPath(fileId, folderPath));
    await this.usage.writeAudit({ actor, action: "file.patch", scope: file.scope, fileId, detail: { folderPath } });
  }

  /** Permanent. A file that is not there, or not in `scope`, is left alone without an error. */
  async delete(fileId: string, scope: string, actor = "system"): Promise<void> {
    const store = this.store();
    const file = must(await this.files.findById(fileId));
    if (!file || !isInScope(scope, file.scope)) return;
    const { orphanedKey } = must(await this.files.delete(fileId));
    if (orphanedKey) await this.discard(store, orphanedKey);
    await this.usage.writeAudit({ actor, action: "file.delete.hard", scope: file.scope, fileId });
  }

  async getDownloadUrl(fileId: string, scope: string): Promise<string> {
    const store = this.store();
    const file = await this.find(fileId, scope);
    const ttl = file.visibility === "public" ? PUBLIC_URL_TTL_SECONDS : PRIVATE_URL_TTL_SECONDS;
    // The same URL for half its life: the browser can cache the file, and R2 is asked once.
    return getOrSet(cacheKey("storage", "url", file.id), Math.floor(ttl / 2), async () => {
      await this.assertBucketAllows("B");
      const url = await store.presignDownload(file.storageKey, {
        expiresInSeconds: ttl,
        contentDisposition: attachmentDisposition(file.name),
        cacheControl: `private, max-age=${ttl}`,
      });
      await this.record("B");
      return url;
    });
  }

  async download(fileId: string, scope: string, ifNoneMatch?: string): Promise<ConditionalDownloadResult> {
    const store = this.store();
    const file = await this.find(fileId, scope);
    const etag = `"${file.sha256}"`;
    // The content hash is a strong ETag, so a match costs no read from the bucket.
    if (ifNoneMatch?.split(",").some((tag) => ["*", etag].includes(tag.trim().replace(/^W\//i, "")))) {
      return { notModified: true, etag };
    }
    await this.assertBucketAllows("B");
    const body = await store.get(file.storageKey);
    if (!body) throw new StorageFileNotFoundError(fileId);
    await this.record("B");
    return {
      body,
      contentType: file.mimeType,
      contentDisposition: attachmentDisposition(file.name),
      contentLength: String(body.byteLength),
      etag,
    };
  }

  private store(): IObjectStore {
    if (!this.objectStore) throw new FileStorageDisabledError();
    return this.objectStore;
  }

  private async find(fileId: string, scope: string): Promise<StorageFileWithObject> {
    const file = must(await this.files.findById(fileId));
    if (!file || !isInScope(scope, file.scope)) throw new StorageFileNotFoundError(fileId);
    return file;
  }

  /** `false` when the same content got stored by someone else meanwhile and this copy was dropped. */
  private async storeNewObject(store: IObjectStore, sha256: string, buffer: Buffer, file: NewStorageFile): Promise<boolean> {
    await this.assertBucketAllows("A", buffer.byteLength);
    const id = randomUUID();
    const object = { id, sha256, storageKey: `objects/${id}`, sizeBytes: buffer.byteLength };
    await store.put(object.storageKey, buffer, file.mimeType);
    await this.record("A");
    const added = await this.files.addWithObject(object, file);
    if (!added.ok || !added.value) await this.discard(store, object.storageKey);
    return must(added);
  }

  /** Removes an object no row points at. A failure leaves bytes behind, never a broken record. */
  private async discard(store: IObjectStore, key: string): Promise<void> {
    try {
      await store.delete(key);
    } catch (error) {
      this.logger.error("[FileStorageService] object could not be removed from the bucket", { key, error });
    }
  }

  private async assertTypeAllowed(scope: string, fileName: string, mimeType: string, buffer: Buffer): Promise<void> {
    const chain = [...scopeChain(scope), ""];
    const policies = must(await this.rules.findFileTypePolicies(chain));
    const own = chain.map((prefix) => policies.find((policy) => policy.scopePrefix === prefix)).find(Boolean);
    if (!isAllowedFile(own ?? DEFAULT_FILE_TYPES, fileName, mimeType, buffer)) {
      throw new StorageRefusedError("file_type", `${mimeType} as ${fileName}`);
    }
  }

  /** Every quota above the scope applies, so a subject cannot grow past its faculty's limit. */
  private async assertWithinQuotas(scope: string, bytes: number): Promise<void> {
    for (const quota of must(await this.rules.findQuotas(scopeChain(scope)))) {
      if (must(await this.usage.scopeBytes(quota.scope)) + bytes > quota.limitBytes) {
        throw new StorageRefusedError("scope_quota", quota.scope);
      }
    }
  }

  /**
   * Refuses at the soft threshold of each limit, before the free plan is used up. The provider's
   * figures lag behind and cover the whole account, ours are current and cover one bucket: the
   * larger of the two counts.
   */
  private async assertBucketAllows(operation: StorageOperationClass, addedBytes = 0): Promise<void> {
    const limits = effectiveLimits(must(await this.rules.findLimits()));
    const share = limits.softThresholdPct / 100;
    const account = await this.account?.read();
    if (addedBytes > 0) {
      const { bytes } = must(await this.usage.objectTotals());
      const stored = Math.max(bytes, account?.storedBytes ?? 0);
      if (stored + addedBytes > limits.storageBytesLimit * share) throw new StorageRefusedError("bucket_limit", "stored bytes");
    }
    const own = must(await this.usage.operations(currentPeriod()));
    const key = operation === "A" ? "classAOps" : "classBOps";
    const limit = operation === "A" ? limits.classAOpsLimit : limits.classBOpsLimit;
    if (Math.max(own[key], account?.[key] ?? 0) + 1 > limit * share) {
      throw new StorageRefusedError(operation === "A" ? "bucket_limit" : "read_limit", `class ${operation} operations`);
    }
  }

  private async record(operation: StorageOperationClass): Promise<void> {
    // A lost count must not fail a call that already happened; the repository logs it.
    await this.usage.recordOperation(currentPeriod(), operation);
  }
}
