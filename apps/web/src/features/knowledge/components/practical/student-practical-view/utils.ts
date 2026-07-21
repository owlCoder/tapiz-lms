import type { PracticalActivitySummaryDto } from "../../../models/PracticalActivity";
import { z } from "zod";
import { dateLocale } from "../../../../../utils/date";

const jsonObjectSchema = z.record(z.string(), z.unknown()).or(z.array(z.unknown()));

export function isJsonContent(value: string) {
  try {
    return jsonObjectSchema.safeParse(JSON.parse(value)).success;
  } catch {
    return false;
  }
}

export function formatDate(value: string | null) {
  if (!value) return "-";
  return new Date(value).toLocaleString(dateLocale(), {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function isUploadOpen(activity: PracticalActivitySummaryDto) {
  const now = new Date();
  if (activity.uploadsOpenAt && new Date(activity.uploadsOpenAt) > now) return false;
  if (activity.uploadsCloseAt && new Date(activity.uploadsCloseAt) < now) return false;
  return true;
}
