import { useState } from "react";
import type { CourseDesignNode, CourseDesignWorkloadBucket, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Button, CalendarWeek, Clock, Edit, InfoBanner, SectionCard, SegmentedTabs, Sparkline, StatusBadge, Surface, WarningTriangle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";
import { dateLocale } from "../../../utils/date";

export function CourseWorkloadPlan({ workspace, onEdit }: { workspace: CourseDesignWorkspace; onEdit: (node: CourseDesignNode) => void }) {
  const { t } = useTranslation("courseDesign");
  const [mode, setMode] = useState<"planned" | "current">("planned");
  const buckets = workspace.workload[mode];
  const dated = buckets.filter((bucket) => bucket.key !== "unscheduled");
  const unscheduled = buckets.find((bucket) => bucket.key === "unscheduled");
  const max = Math.max(workspace.workload.overloadThresholdMinutes, ...dated.map((bucket) => bucket.totalMinutes));
  const formatDate = (value: string | null) => value ? new Intl.DateTimeFormat(dateLocale(), { day: "2-digit", month: "short" }).format(new Date(value)) : "";
  return (
    <div className="space-y-5">
      <InfoBanner text={t("workload.info", { hours: workspace.workload.overloadThresholdMinutes / 60 })} />
      <SectionCard title={t("workload.title")} description={t("workload.description")} action={<SegmentedTabs size="sm" activeId={mode} onChange={(id) => setMode(id as "planned" | "current")} items={[{ id: "planned", label: t("workload.planned") }, { id: "current", label: t("workload.current") }]} />}>
        {dated.length === 0 ? <WorkloadEmpty /> : <div className="grid gap-4 lg:grid-cols-2">{dated.map((bucket) => <WorkloadWeek key={bucket.key} bucket={bucket} max={max} threshold={workspace.workload.overloadThresholdMinutes} dateLabel={`${formatDate(bucket.startsAt)} – ${formatDate(bucket.endsAt)}`} workspace={workspace} onEdit={onEdit} />)}</div>}
      </SectionCard>
      {unscheduled && unscheduled.itemCount > 0 && <SectionCard title={t("workload.unscheduledTitle")} description={t("workload.unscheduledDescription")}><div className="grid gap-3 md:grid-cols-2">{unscheduled.items.map((item) => {
        const node = workspace.nodes.find((entry) => entry.key === item.nodeKey)!;
        return <Surface key={item.nodeKey} variant="muted" radius="lg" padding="sm" className="flex items-center gap-3"><Clock size={16} className="text-txt-4" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-txt-1">{item.title}</p><p className="text-xs text-txt-3">{t("workload.minutes", { value: item.minutes })}</p></div><Button icon={<Edit size={14} />} variant="ghost" size="xs" onClick={() => onEdit(node)}>{t("actions.edit")}</Button></Surface>;
      })}</div></SectionCard>}
    </div>
  );
}

function WorkloadWeek({ bucket, max, threshold, dateLabel, workspace, onEdit }: { bucket: CourseDesignWorkloadBucket; max: number; threshold: number; dateLabel: string; workspace: CourseDesignWorkspace; onEdit: (node: CourseDesignNode) => void }) {
  const { t } = useTranslation("courseDesign");
  const percent = Math.min(100, Math.round((bucket.totalMinutes / max) * 100));
  return <Surface variant="muted" radius="lg" padding="md" className="space-y-4"><div className="flex items-start justify-between gap-3"><div className="flex items-center gap-3"><span className="tapiz-icon-tile flex size-10 items-center justify-center rounded-lg"><CalendarWeek size={18} /></span><div><h3 className="font-semibold text-txt-1">{dateLabel}</h3><p className="text-xs text-txt-3">{t("workload.items", { count: bucket.itemCount })}</p></div></div><StatusBadge variant={bucket.overloaded ? "warning" : "success"} label={t("workload.hours", { value: Math.round(bucket.totalMinutes / 6) / 10 })} /></div><div><div className="h-2 overflow-hidden rounded-full bg-ink-300"><div className={bucket.overloaded ? "h-full rounded-full bg-warning transition-all" : "h-full rounded-full bg-primary-300 transition-all"} style={{ width: `${percent}%` }} /></div><div className="mt-1.5 flex justify-between text-xs text-txt-4"><span>{t("workload.total")}</span><span>{t("workload.limit", { value: threshold / 60 })}</span></div></div><Sparkline values={bucket.items.map((item) => item.minutes)} height={34} label={t("workload.distribution")} />{bucket.overloaded && <p className="flex gap-2 text-sm text-warning"><WarningTriangle size={16} className="mt-0.5 shrink-0" />{t("workload.overloaded")}</p>}<div className="space-y-2">{bucket.items.map((item) => {
    const node = workspace.nodes.find((entry) => entry.key === item.nodeKey)!;
    return <button type="button" key={item.nodeKey} onClick={() => onEdit(node)} className="flex w-full items-center justify-between gap-3 rounded-lg border border-border/60 bg-ink-100 px-3 py-2 text-left transition hover:border-border-hi"><span className="truncate text-sm text-txt-2">{item.title}</span><span className="shrink-0 text-xs font-semibold text-txt-3">{t("workload.minutes", { value: item.minutes })}</span></button>;
  })}</div></Surface>;
}

function WorkloadEmpty() {
  const { t } = useTranslation("courseDesign");
  return <div className="py-14 text-center"><Clock size={34} className="mx-auto text-primary-300" /><h3 className="mt-4 text-base font-semibold text-txt-1">{t("workload.emptyTitle")}</h3><p className="mx-auto mt-2 max-w-xl text-sm text-txt-3">{t("workload.emptyDescription")}</p></div>;
}
