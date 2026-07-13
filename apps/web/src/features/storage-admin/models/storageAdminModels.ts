export type {
  StorageQuotaDto,
  StorageFileTypePolicyDto,
  StorageStatisticsDto,
  StorageAuditLogEntry,
  StorageProviderUsageDto,
  StorageProviderLimitDto,
  StorageProviderScopeBreakdownEntry,
} from "@tapizlabs/sdk/contracts";

export interface QuotaFormState {
  scope: string;
  limitGb: string;
  softThresholdPct: string;
}

export const BYTES_PER_GB = 1024 * 1024 * 1024;

export function bytesToGb(bytes: number | null | undefined): string {
  if (bytes == null) return "";
  return (bytes / BYTES_PER_GB).toString();
}

export function gbToBytes(gb: string): number | null {
  const n = Number(gb);
  if (!gb.trim() || Number.isNaN(n) || n <= 0) return null;
  return Math.round(n * BYTES_PER_GB);
}

export function formatBytes(bytes: number | null | undefined): string {
  if (bytes == null) return "—";
  const units = ["B", "KB", "MB", "GB", "TB"];
  let value = bytes;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  const precision = unitIndex === 0 ? 0 : 1;
  return `${value.toFixed(precision)} ${units[unitIndex]}`;
}
