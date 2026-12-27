import { useState } from "react";
import type { CourseDesignNode, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Calendar, CalendarWeek, Clock, EmptyState, Panel } from "@tapizlabs/ui";
import { useNamespace } from "../../../i18n/useNamespace";
import { FilterChip } from "../../../shared/components/ui/FilterChip";
import { dateLocale } from "../../../utils/date";

interface CourseWorkloadPlanProps {
  workspace: CourseDesignWorkspace;
  onEdit: (node: CourseDesignNode) => void;
}

/** Estimated work week by week, against the threshold that calls for a second look. */
export function CourseWorkloadPlan({ workspace, onEdit }: CourseWorkloadPlanProps) {
  const { t } = useNamespace("courseDesign");
  const [mode, setMode] = useState<"planned" | "current">("planned");
  const buckets = workspace.workload[mode];
  const dated = buckets.filter((bucket) => bucket.key !== "unscheduled");
  const unscheduled = buckets.find((bucket) => bucket.key === "unscheduled");
  const threshold = workspace.workload.overloadThresholdMinutes;
  const max = Math.max(threshold, ...dated.map((bucket) => bucket.totalMinutes));
  const day = (value: string | null) => (value ? new Intl.DateTimeFormat(dateLocale(), { day: "numeric", month: "short" }).format(new Date(value)) : "");

  const item = (entry: { nodeKey: string; title: string; minutes: number }) => {
    const node = workspace.nodes.find((candidate) => candidate.key === entry.nodeKey);
    return (
      <button key={entry.nodeKey} type="button" disabled={!node} onClick={() => node && onEdit(node)} className="inline-flex min-h-9 max-w-full cursor-pointer items-center gap-2 rounded-[10px] border border-border bg-ink-200 px-2.5 text-xs font-semibold text-txt-1 hover:bg-ink-300">
        <span className="truncate">{entry.title}</span>
        <span className="shrink-0 font-mono text-txt-3">{t("workload.minutes", { value: entry.minutes })}</span>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        <FilterChip icon={<Calendar size={13} />} label={t("workload.planned")} active={mode === "planned"} onClick={() => setMode("planned")} />
        <FilterChip icon={<Clock size={13} />} label={t("workload.current")} active={mode === "current"} onClick={() => setMode("current")} />
      </div>
      <Panel title={t("workload.title")} icon={<CalendarWeek size={17} />}>
        {dated.length === 0 ? (
          <EmptyState surface={false} size="compact" className="border-t border-(--tapiz-card-border)" icon={<Clock />} title={t("workload.emptyTitle")} description={t("workload.emptyDescription")} />
        ) : (
          <ul>
            {dated.map((bucket) => (
              <li key={bucket.key} className="border-t border-(--tapiz-card-border) px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="text-sm font-semibold text-txt-1">{`${day(bucket.startsAt)} – ${day(bucket.endsAt)}`}</p>
                  <p className={`font-mono text-sm font-bold ${bucket.overloaded ? "text-signal-400" : "text-txt-1"}`}>{t("workload.hours", { value: Math.round(bucket.totalMinutes / 6) / 10 })}</p>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-ink-300">
                  <div className={`h-full rounded-full ${bucket.overloaded ? "bg-signal-400" : "bg-txt-1"}`} style={{ width: `${Math.min(100, Math.round((bucket.totalMinutes / max) * 100))}%` }} />
                </div>
                {bucket.overloaded && <p className="mt-1.5 text-xs text-signal-400">{t("workload.overloaded")}</p>}
                <div className="mt-2 flex flex-wrap gap-1.5">{bucket.items.map(item)}</div>
              </li>
            ))}
          </ul>
        )}
        <p className="border-t border-(--tapiz-card-border) px-4 py-2.5 text-xs text-txt-3">{t("workload.info", { hours: threshold / 60 })}</p>
      </Panel>
      {unscheduled && unscheduled.itemCount > 0 && (
        <Panel title={t("workload.unscheduledTitle")} icon={<Clock size={17} />} count={unscheduled.itemCount}>
          <p className="border-t border-(--tapiz-card-border) px-4 pt-3 text-xs text-txt-3">{t("workload.unscheduledDescription")}</p>
          <div className="flex flex-wrap gap-1.5 px-4 py-3">{unscheduled.items.map(item)}</div>
        </Panel>
      )}
    </div>
  );
}
