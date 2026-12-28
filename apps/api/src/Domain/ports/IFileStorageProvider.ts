export interface UploadResult {
  fileId: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export interface StoredFileListItem {
  fileId: string;
  folderPath: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  createdBy: string;
  createdAt: string;
}

export interface StoredFileListResult {
  items: StoredFileListItem[];
  nextCursor: string | null;
}

export interface DownloadResult {
  notModified?: false;
  body: Uint8Array;
  contentType: string | null;
  contentDisposition: string | null;
  contentLength: string | null;
  etag: string | null;
}

/**
 * Conditional download outcome: when the caller supplies an `If-None-Match`
 * value that still matches the file's ETag, storage answers 304 and no bytes
 * are transferred (or billed as an R2 read) — propagate it to the client.
 */
export type ConditionalDownloadResult = DownloadResult | { notModified: true; etag: string | null };

/**
 * `scope` is Tapiz Storage v2's opaque hierarchical tenant path (e.g.
 * `lms/faculty:42/subject:301`, see planstorage.md section 0). It is required
 * on every method — v2 rejects file-scoped operations unless the caller's
 * claimed scope matches (or is an ancestor of) the file's own scope, since
 * the data plane authenticates with one secret shared across all tenants and
 * has no other per-request tenant boundary. `actor` is an opaque identity
 * string for audit logging (e.g. `assistant:517`, `student:9001`).
 */
export interface IFileStorageProvider {
  /** True while file storage is switched off; every method below then throws. */
  readonly disabled?: boolean;
  upload(fileName: string, mimeType: string, buffer: Buffer, scope: string, actor: string, folderPath?: string, isPublic?: boolean): Promise<UploadResult>;
  /** `descendants` also lists every scope below `scope`. */
  list(scope: string, options?: { folderPath?: string; cursor?: string; limit?: number; descendants?: boolean }): Promise<StoredFileListResult>;
  /** Moves metadata only; the storage object/file id stays intact for existing content references. */
  updateFolderPath(fileId: string, scope: string, folderPath: string, actor: string): Promise<void>;
  delete(fileId: string, scope: string, actor?: string): Promise<void>;
  getDownloadUrl(fileId: string, scope: string): Promise<string>;
  download(fileId: string, scope: string, ifNoneMatch?: string): Promise<ConditionalDownloadResult>;
}
