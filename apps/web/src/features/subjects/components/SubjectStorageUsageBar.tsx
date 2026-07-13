import { useTranslation } from "react-i18next";
import { InfoBanner, Progress } from "@tapizlabs/ui";
import { useSubjectStorageUsage } from "../hooks";
import type { SubjectStorageUsage } from "@tapizlabs/sdk/subjects";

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

export function SubjectStorageUsageBar({ subjectId }: SubjectStorageUsageBarProps) {
  const { t } = useTranslation("subjects");
  const { data: usage, isLoading } = useSubjectStorageUsage(subjectId);

  if (isLoading || !usage) return null;

  const retentionBanner = <InfoBanner text={t("storageUsage.retentionNotice")} variant="warn" />;

  if (usage.limitBytes == null) {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-xs text-txt-4">
          {t("storageUsage.usedUnlimited", { used: formatBytes(usage.usedBytes) })}
        </p>
        {retentionBanner}
      </div>
    );
  }

  const pct = usage.usedPct == null ? 0 : Math.round(usage.usedPct);

  return (
    <div className="flex flex-col gap-2">
      <div className="max-w-xs">
        <Progress value={pct} max={100} tone={usageTone(usage.state)} />
        <p className="mt-1 text-xs text-txt-4">
          {t("storageUsage.usedOfLimit", {
            used: formatBytes(usage.usedBytes),
            limit: formatBytes(usage.limitBytes),
            pct,
          })}
        </p>
      </div>
      {retentionBanner}
    </div>
  );
}
