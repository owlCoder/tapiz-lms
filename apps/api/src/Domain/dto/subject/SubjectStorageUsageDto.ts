export interface SubjectStorageUsageDto {
  scope: string;
  limitBytes: number | null;
  usedBytes: number;
  freeBytes: number | null;
  usedPct: number | null;
  softThresholdPct: number;
  state: "ok" | "warning" | "exceeded";
}
