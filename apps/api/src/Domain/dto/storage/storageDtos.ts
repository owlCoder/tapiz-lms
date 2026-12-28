export type StorageUsageState = "ok" | "warning" | "exceeded";

export interface StorageFileRecord {
  id: string;
  scope: string;
  folderPath: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  visibility: "private" | "public";
  createdBy: string;
  createdAt: Date;
}

/** A file together with where its bytes are. */
export interface StorageFileWithObject extends StorageFileRecord {
  storageKey: string;
  sha256: string;
}

export interface StorageQuota {
  scope: string;
  limitBytes: number;
  softThresholdPct: number;
  setBy: string;
  updatedAt: Date;
}

export interface StorageQuotaWithUsage extends StorageQuota {
  usage: { usedBytes: number; freeBytes: number; usedPct: number; state: StorageUsageState };
}

export interface StorageFileTypePolicy {
  scopePrefix: string;
  allowedExt: string[];
  allowedMime: string[];
  setBy: string;
  updatedAt: Date;
}

/** Limits of the whole account; storing and reading stop at `softThresholdPct` of each. */
export interface StorageBucketLimits {
  storageBytesLimit: number;
  classAOpsLimit: number;
  classBOpsLimit: number;
  softThresholdPct: number;
}

export interface StorageLimits extends StorageBucketLimits {
  setBy: string;
  updatedAt: Date;
}

export type StorageLimitsUpdate = Partial<StorageBucketLimits>;

export interface StorageScopeTotal {
  scope: string;
  usedBytes: number;
  fileCount: number;
}

export interface StorageStatistics {
  totalFiles: number;
  totalBytes: number;
  totalObjects: number;
  totalObjectBytes: number;
  dedupRatio: number;
  trend: { date: string; bytesAdded: number; filesAdded: number }[];
  topScopes: StorageScopeTotal[];
}

export interface StorageMetric {
  /** What the limit is checked against: the larger of the two counts below. */
  used: number;
  limit: number;
  usedPct: number;
  /** Counted by this application, for its own bucket. */
  own: number;
  /** Counted by the provider for the whole account; `null` without those figures. */
  account: number | null;
}

export interface StorageBucketUsage {
  period: string;
  storage: StorageMetric;
  classAOps: StorageMetric;
  classBOps: StorageMetric;
  softThresholdPct: number;
  /** The most an admin can set. */
  maximums: StorageBucketLimits;
  account: {
    /** Whether the provider's figures are set up at all. */
    configured: boolean;
    /** When the figures in use were read; `null` if there are none. */
    readAt: string | null;
  };
  breakdown: (StorageScopeTotal & { pctOfProviderStorage: number | null })[];
}

export interface StorageAuditEntry {
  id: number;
  ts: Date;
  actor: string;
  action: string;
  scope: string | null;
  fileId: string | null;
  detail: Record<string, unknown>;
}

export interface StorageAuditQuery {
  scope?: string;
  actor?: string;
  action?: string;
  from?: string;
  to?: string;
  cursor?: string;
  limit: number;
}
