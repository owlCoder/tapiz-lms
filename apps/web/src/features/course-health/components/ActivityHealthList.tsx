import { useState } from "react";
import { Badge, CheckSquare, EmptyState, Surface } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { SignalBadge } from "./SignalBadge";

const PAGE_SIZE = 4;

export function ActivityHealthList({ activities }: { activities: CourseHealthResult["activities"] }) {
  const { t } = useTranslation("analytics");
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(activities.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleActivities = activities.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  return (
    <Surface radius="xl" padding="none" className="overflow-hidden border-border/60">
      <div className="border-b border-border/60 p-5">
        <div className="flex items-center gap-3"><CheckSquare size={19} className="text-primary-300" /><div className="min-w-0 flex-1"><h2 className="font-semibold text-txt-1">{t("courseHealth.activities.title")}</h2><p className="text-xs-plus text-txt-3">{t("courseHealth.activities.subtitle")}</p></div><Badge variant="muted">{activities.length}</Badge></div>
      </div>
      {activities.length === 0 ? <div className="p-5"><EmptyState size="compact" glyph="forms" surface={false} message={t("courseHealth.activities.empty")} /></div> : (
        <div className="grid gap-3 p-4">
          {visibleActivities.map((item) => (
            <div key={item.activityId} className="group rounded-xl border border-border/50 bg-ink-100/45 p-4 transition hover:border-primary-300/25 hover:bg-ink-100/75">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="truncate text-sm font-semibold text-txt-1">{item.title}</p><p className="mt-1 text-xs text-txt-4">{item.completionPercent === null ? t("courseHealth.activities.notDue") : t("courseHealth.activities.completion", { submitted: item.submissions, eligible: item.eligibleStudents, percent: item.completionPercent })}</p></div>
                <SignalBadge status={item.status} />
              </div>
              <div className="mt-4 flex items-center gap-3">
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-300"><div className="h-full rounded-full bg-gradient-to-r from-primary-300 to-signal-400 transition-all duration-700" style={{ width: `${item.completionPercent ?? 4}%` }} /></div>
                <span className="w-10 text-right font-mono text-xs font-semibold text-txt-3">{item.completionPercent == null ? "—" : `${item.completionPercent}%`}</span>
              </div>
            </div>
          ))}
          {totalPages > 1 ? <Pagination page={safePage} totalPages={totalPages} totalItems={activities.length} pageSize={PAGE_SIZE} onChange={setPage} /> : null}
        </div>
      )}
    </Surface>
  );
}
