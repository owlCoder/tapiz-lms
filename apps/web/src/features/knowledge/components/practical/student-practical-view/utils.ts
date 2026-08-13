import type { PracticalActivitySummaryDto } from "../../../models/PracticalActivity";
export { formatBytes, formatDate, isJsonContent } from "../utils/contentFormatters";

export function isUploadOpen(activity: PracticalActivitySummaryDto) {
  const now = new Date();
  if (activity.uploadsOpenAt && new Date(activity.uploadsOpenAt) > now) return false;
  if (activity.uploadsCloseAt && new Date(activity.uploadsCloseAt) < now) return false;
  return true;
}
