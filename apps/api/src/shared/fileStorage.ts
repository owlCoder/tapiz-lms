/**
 * File storage (an R2 or other S3-compatible bucket) is on only with `FILE_STORAGE_ENABLED=true`.
 * Anything else, or a missing bucket or key, is off: the API answers 503
 * `FILE_STORAGE_UNAVAILABLE`, never touches the bucket and never changes the records that point at
 * stored files.
 */
export function isFileStorageEnabled(): boolean {
  return process.env.FILE_STORAGE_ENABLED === "true";
}

export interface ObjectStoreConfig {
  /** Unset for AWS S3 itself; the account URL for R2, the local address for MinIO. */
  endpoint?: string;
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
}

export function objectStoreConfig(env: NodeJS.ProcessEnv = process.env): ObjectStoreConfig | null {
  const bucket = env.STORAGE_S3_BUCKET;
  const accessKeyId = env.STORAGE_S3_ACCESS_KEY_ID;
  const secretAccessKey = env.STORAGE_S3_SECRET_ACCESS_KEY;
  if (!bucket || !accessKeyId || !secretAccessKey) return null;
  return {
    endpoint: env.STORAGE_S3_ENDPOINT || undefined,
    region: env.STORAGE_S3_REGION || "auto",
    bucket,
    accessKeyId,
    secretAccessKey,
  };
}

/**
 * A Cloudflare "Account Analytics: Read" token and the account it reads, both optional. With them
 * the limits are also checked against what Cloudflare counts for the whole account.
 */
export function accountAnalyticsConfig(env: NodeJS.ProcessEnv = process.env): { accountId: string; token: string } | null {
  const accountId = env.CLOUDFLARE_ACCOUNT_ID?.trim();
  const token = env.CLOUDFLARE_ANALYTICS_TOKEN?.trim();
  return accountId && token ? { accountId, token } : null;
}
