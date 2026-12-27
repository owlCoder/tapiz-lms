import { useTranslation } from "react-i18next";
import { Progress } from "@tapizlabs/ui";
import type { SubjectStorageUsage } from "@tapizlabs/sdk/subjects";
import { useSubjectStorageUsage } from "../hooks";

interface SubjectStorageUsageBarProps {
  subjectId: number;
}

function formatBytes(bytes: number): string {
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

function usageTone(state: SubjectStorageUsage["state"]): "accent" | "warning" | "danger" {
  if (state === "exceeded") return "danger";
  if (state === "warning") return "warning";
  return "accent";
}

/** A quiet footnote: the space the subject's files take and how long they are kept. */
export function SubjectStorageUsageBar({ subjectId }: SubjectStorageUsageBarProps) {
  const { t } = useTranslation("subjects");
  const { data: usage, isLoading } = useSubjectStorageUsage(subjectId);

  if (isLoading || !usage) return null;

  const pct = usage.usedPct == null ? 0 : Math.round(usage.usedPct);

  return (
    <div className="space-y-1.5 px-1 text-xs text-txt-4">
      {usage.limitBytes == null ? (
        <p>{t("storageUsage.usedUnlimited", { used: formatBytes(usage.usedBytes) })}</p>
      ) : (
        <div className="max-w-xs space-y-1">
          <Progress value={pct} max={100} tone={usageTone(usage.state)} />
          <p>{t("storageUsage.usedOfLimit", { used: formatBytes(usage.usedBytes), limit: formatBytes(usage.limitBytes), pct })}</p>
        </div>
      )}
      <p>{t("storageUsage.retentionNotice")}</p>
    </div>
  );
}
