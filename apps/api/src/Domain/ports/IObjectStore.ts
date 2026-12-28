/** The S3 API calls the file storage needs, against one bucket (R2 in production, MinIO locally). */
export interface IObjectStore {
  put(key: string, body: Buffer, contentType: string): Promise<void>;
  /** `null` when the bucket has no object under that key. */
  get(key: string): Promise<Uint8Array | null>;
  delete(key: string): Promise<void>;
  /** A time-limited GET URL the browser can open directly. */
  presignDownload(key: string, options: { expiresInSeconds: number; contentDisposition: string; cacheControl: string }): Promise<string>;
  /** Rejects when the bucket cannot be reached with the configured credentials. */
  ping(timeoutMs: number): Promise<void>;
}
