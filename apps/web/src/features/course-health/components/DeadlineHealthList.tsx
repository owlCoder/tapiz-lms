import { CalendarMonth, StatusBadge } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { dateLocale, formatTime } from "../../../utils/date";
import { HealthColumn } from "./HealthColumn";

/** Deadlines stay in date order: that is how they are read. */
export function DeadlineHealthList({ deadlines }: { deadlines: CourseHealthResult["deadlines"] }) {
  const { t } = useTranslation("analytics");

  return (
    <HealthColumn
      title={t("courseHealth.deadlines.title")}
      icon={<CalendarMonth size={16} />}
      count={deadlines.length}
      empty={{ title: t("courseHealth.deadlines.empty"), description: t("courseHealth.deadlines.subtitle") }}
    >
      {deadlines.map((item) => (
        <li key={`${item.entityType}-${item.entityId}`} className="flex gap-3 px-4 py-3">
          <div className="grid w-11 shrink-0 content-center justify-items-center self-start rounded-lg bg-(--tapiz-bg-surface-muted) py-1">
            <span className="font-mono text-base font-bold leading-tight text-txt-1">{new Date(item.closesAt).getDate()}</span>
            <span className="text-2xs font-semibold text-txt-3">{new Date(item.closesAt).toLocaleDateString(dateLocale(), { month: "short" })}</span>
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold wrap-break-word text-txt-1">{item.title}</p>
            <p className="font-mono text-xs tabular-nums text-txt-3">{formatTime(item.closesAt)}</p>
            <div className="flex flex-wrap gap-1.5">
              {item.tightWindow && <StatusBadge variant="warning" label={t("courseHealth.deadlines.tight", { hours: item.windowHours })} />}
              {item.clustered && <StatusBadge variant="warning" label={t("courseHealth.deadlines.clustered", { count: item.clusterSize })} />}
              {!item.tightWindow && !item.clustered && <StatusBadge variant="success" label={t("courseHealth.status.healthy")} />}
            </div>
          </div>
        </li>
      ))}
    </HealthColumn>
  );
}
