import { useState } from "react";
import { Badge, CalendarMonth, EmptyState, Surface } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import type { CourseHealthResult } from "@tapizlabs/sdk/course-health";
import { Pagination } from "../../../shared/components/shared/Pagination";
import { dateLocale } from "../../../utils/date";

const PAGE_SIZE = 6;

export function DeadlineHealthList({ deadlines }: { deadlines: CourseHealthResult["deadlines"] }) {
  const { t } = useTranslation("analytics");
  const [page, setPage] = useState(1);
  const totalPages = Math.max(1, Math.ceil(deadlines.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visibleDeadlines = deadlines.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  return (
    <Surface radius="xl" padding="none" className="overflow-hidden">
      <div className="border-b border-border/60 p-5"><div className="flex items-center gap-3"><CalendarMonth size={19} className="text-txt-3" /><div className="min-w-0 flex-1"><h2 className="font-semibold text-txt-1">{t("courseHealth.deadlines.title")}</h2><p className="text-xs-plus text-txt-3">{t("courseHealth.deadlines.subtitle")}</p></div><Badge variant="muted">{deadlines.length}</Badge></div></div>
      {deadlines.length === 0 ? <div className="p-5"><EmptyState size="compact" glyph="timetable" surface={false} message={t("courseHealth.deadlines.empty")} /></div> : (
        <div className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-3">
          {visibleDeadlines.map((item, index) => <div key={`${item.entityType}-${item.entityId}`} className="relative overflow-hidden rounded-xl border border-border/50 bg-ink-100/45 p-4 transition hover:-translate-y-0.5 hover:border-primary-300/25"><span className="absolute left-0 top-0 h-full w-1 bg-primary-300" /><div className="flex items-start gap-3"><div className="tapiz-icon-tile grid size-9 shrink-0 place-items-center rounded-xl font-mono text-xs font-bold">{(safePage - 1) * PAGE_SIZE + index + 1}</div><div className="min-w-0"><p className="truncate text-sm font-semibold text-txt-1">{item.title}</p><p className="mt-1 text-xs text-txt-4">{new Intl.DateTimeFormat(dateLocale(), { dateStyle: "medium", timeStyle: "short" }).format(new Date(item.closesAt))}</p></div></div><div className="mt-4 flex flex-wrap gap-2">{item.tightWindow && <Badge variant="warning">{t("courseHealth.deadlines.tight", { hours: item.windowHours })}</Badge>}{item.clustered && <Badge variant="warning">{t("courseHealth.deadlines.clustered", { count: item.clusterSize })}</Badge>}{!item.tightWindow && !item.clustered && <Badge variant="success">{t("courseHealth.status.healthy")}</Badge>}</div></div>)}
          {totalPages > 1 ? <div className="md:col-span-2 xl:col-span-3"><Pagination page={safePage} totalPages={totalPages} totalItems={deadlines.length} pageSize={PAGE_SIZE} onChange={setPage} /></div> : null}
        </div>
      )}
    </Surface>
  );
}
