import type { ApiContractStatus } from "../../../Domain/models/ApiContractVersion";

export function validateApiContractDates(status: ApiContractStatus, releaseAt: Date, deprecationAt: Date | null, sunsetAt: Date | null): string | null {
  if (deprecationAt && deprecationAt < releaseAt) return "deprecation_before_release";
  if (sunsetAt && sunsetAt < releaseAt) return "sunset_before_release";
  if (deprecationAt && sunsetAt && sunsetAt < deprecationAt) return "sunset_before_deprecation";
  if (status === "deprecated" && !deprecationAt) return "deprecation_date_required";
  if (status === "sunset" && !sunsetAt) return "sunset_date_required";
  return null;
}

export function validateApiContractTransition(from: ApiContractStatus, to: ApiContractStatus): boolean {
  if (from === to) return true;
  return (from === "current" && (to === "deprecated" || to === "sunset")) || (from === "deprecated" && to === "sunset");
}
