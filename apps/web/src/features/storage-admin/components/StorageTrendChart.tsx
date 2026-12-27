import { useTranslation } from "react-i18next";
import { formatDate } from "../../../utils/date";
import { formatBytes } from "../models/storageAdminModels";

interface StorageTrendChartProps {
  days: { date: string; bytesAdded: number; filesAdded: number }[];
}

/** How much arrived each day, one bar per day with its figures on hover. */
export function StorageTrendChart({ days }: StorageTrendChartProps) {
  const { t } = useTranslation("storageAdmin");
  const busiest = Math.max(1, ...days.map((day) => day.bytesAdded));
  const label = (day: StorageTrendChartProps["days"][number]) =>
    `${formatDate(day.date)} · ${formatBytes(day.bytesAdded)} · ${t("shared.fileCount", { count: day.filesAdded })}`;

  return (
    <li className="border-t border-(--tapiz-card-border) px-4 py-4">
      <p className="mb-2 text-xs text-txt-3">{t("statistics.busiestDay", { size: formatBytes(busiest) })}</p>
      <ol className="flex h-40 items-end gap-0.5 border-b border-(--tapiz-control-border)">
        {days.map((day) => (
          <li key={day.date} title={label(day)} aria-label={label(day)} className="flex h-full min-w-0 flex-1 items-end hover:bg-(--tapiz-bg-surface-muted)">
            <span aria-hidden="true" className="w-full rounded-t-xs bg-(--tapiz-accent)" style={{ height: `${Math.max(day.bytesAdded > 0 ? 2 : 0, (day.bytesAdded / busiest) * 100)}%` }} />
          </li>
        ))}
      </ol>
      <div className="mt-1.5 flex justify-between text-xs text-txt-3 tabular-nums">
        <span>{formatDate(days[0].date)}</span>
        <span>{formatDate(days[days.length - 1].date)}</span>
      </div>
    </li>
  );
}
