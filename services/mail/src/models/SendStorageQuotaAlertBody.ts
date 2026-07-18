export type StorageQuotaAlertState = "warning" | "exceeded";

export interface SendStorageQuotaAlertBody {
  to: string;
  scopeLabel: string;
  usedPct: number;
  state: StorageQuotaAlertState;
  appName?: string;
}
