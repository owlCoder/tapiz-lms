import type { DataQualityStatus } from "../../../Domain/models/DataQuality";

export function canTransitionException(from: DataQualityStatus, to: DataQualityStatus): boolean {
  if (from === to) return false;
  if (from === "open") return to === "acknowledged" || to === "resolved" || to === "ignored";
  if (from === "acknowledged") return to === "open" || to === "resolved" || to === "ignored";
  if (from === "stale") return to === "open";
  return false;
}
