export interface UploadResult {
  fileId: string;
  fileName: string;
  mimeType: string;
  size: number;
}

export interface DownloadResult {
  body: Uint8Array;
  contentType: string | null;
  contentDisposition: string | null;
  contentLength: string | null;
}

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
  upload(fileName: string, mimeType: string, buffer: Buffer, scope: string, actor: string, folderPath?: string, isPublic?: boolean): Promise<UploadResult>;
  delete(fileId: string, scope: string): Promise<void>;
  getDownloadUrl(fileId: string, scope: string): Promise<string>;
  download(fileId: string, scope: string): Promise<DownloadResult>;
}
