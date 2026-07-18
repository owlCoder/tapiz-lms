import type { Result } from "../../../shared/result";

export type StorageQuotaAlertState = "ok" | "warning" | "exceeded";

export interface IStorageQuotaAlertRepository {
  /** The last state we alerted on for `scope`, or `null` if never alerted. */
  getLastState(scope: string): Promise<Result<StorageQuotaAlertState | null>>;
  /** Upserts the alerted state for `scope` (the transition just alerted on). */
  setLastState(scope: string, state: StorageQuotaAlertState): Promise<Result<void>>;
}
