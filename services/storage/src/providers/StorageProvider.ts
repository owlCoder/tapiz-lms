/**
 * StorageProvider — exactly the interface from planstorage.md section 5.
 * One abstraction covers R2/B2/S3/Wasabi/MinIO (all S3-compatible); the
 * concrete `S3CompatibleProvider` in S3CompatibleProvider.ts implements it.
 */

export interface PutResult {
  etag: string;
  size: number;
  checksumSha256: string;
}

export interface ObjectStream {
  body: ReadableStream;
  contentType: string | null;
  contentLength: number | null;
}

export interface StorageProvider {
  readonly id: string; // "r2-primary", "b2-replica", "minio-local"

  put(
    key: string,
    body: ReadableStream | Buffer,
    opts: { contentType: string; contentLength?: number; checksumSha256?: string },
  ): Promise<PutResult>;

  get(key: string, range?: { start: number; end?: number }): Promise<ObjectStream>;

  delete(key: string): Promise<void>;

  head(key: string): Promise<{ size: number; etag: string } | null>;

  // Presigned — service exits the data path:
  createPresignedUpload(
    key: string,
    opts: { contentType: string; maxSize: number; expiresInSec: number },
  ): Promise<{ url: string; headers: Record<string, string> }>;

  createPresignedDownload(
    key: string,
    opts: { expiresInSec: number; fileName?: string; disposition?: "inline" | "attachment"; cacheControl?: string },
  ): Promise<string>;

  // Multipart for large files:
  createMultipartUpload(key: string, contentType: string): Promise<{ uploadId: string }>;
  presignPart(key: string, uploadId: string, partNumber: number): Promise<string>;
  completeMultipartUpload(
    key: string,
    uploadId: string,
    parts: { partNumber: number; etag: string }[],
  ): Promise<PutResult>;
  abortMultipartUpload(key: string, uploadId: string): Promise<void>;
}
