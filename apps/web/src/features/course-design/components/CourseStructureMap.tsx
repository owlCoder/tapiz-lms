import { useMemo, useState } from "react";
import type { CourseDesignNode, CourseDesignNodeKey, CourseDesignPlan, CourseDesignWorkspace } from "@tapizlabs/sdk/course-design";
import { Activity, Book, Button, CalendarWeek, CheckSquare, Combobox, FileText, Link2, Plus, SectionCard, StatusBadge, Surface, Trash, WarningTriangle } from "@tapizlabs/ui";
import { useTranslation } from "react-i18next";

interface Props {
  workspace: CourseDesignWorkspace;
  saving: boolean;
  onEdit: (node: CourseDesignNode) => void;
  onSave: (plan: CourseDesignPlan) => void;
}

export function CourseStructureMap({ workspace, saving, onEdit, onSave }: Props) {
  const { t } = useTranslation("courseDesign");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const options = useMemo(() => workspace.nodes.map((node) => ({ value: node.key, label: node.title, description: t(`kinds.${node.kind}`) })), [t, workspace.nodes]);
  const weeks = workspace.nodes.filter((node) => node.kind === "syllabus");
  const unassigned = workspace.nodes.filter((node) => node.kind !== "syllabus" && node.weekNumber === null);
  const prerequisites = workspace.edges.filter((edge) => edge.type === "prerequisite");
  const add = () => {
    if (!from || !to || from === to) return;
    const next = { ...workspace.plan, prerequisites: [...workspace.plan.prerequisites.filter((edge) => !(edge.from === from && edge.to === to)), { from: from as CourseDesignNodeKey, to: to as CourseDesignNodeKey, minimumScorePercent: null }] };
    onSave(next);
    setFrom("");
    setTo("");
  };

  return (
    <div className="space-y-5">
      <Surface radius="xl" padding="none" className="min-w-0 overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border/60 px-5 py-5 sm:px-6">
          <div>
            <h2 className="text-lg font-semibold text-txt-1">{t("map.title")}</h2>
            <p className="mt-1 max-w-3xl text-sm text-txt-3">{t("map.description")}</p>
          </div>
          <StatusBadge variant={workspace.hasDraft ? "pending" : "success"} label={workspace.hasDraft ? t("status.draft") : t("status.published")} />
        </div>

        {workspace.nodes.length === 0 ? <MapEmpty /> : (
          <div className="grid min-w-0 xl:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0 p-5 sm:p-6">
              <div className="relative space-y-4 before:absolute before:bottom-6 before:left-[19px] before:top-6 before:w-px before:bg-primary-300/25">
                {weeks.map((week) => {
                  const children = workspace.nodes.filter((node) => node.weekNumber === week.weekNumber && node.kind !== "syllabus");
                  return (
                    <div key={week.key} className="relative pl-12">
                      <span className="absolute left-0 top-4 z-10 flex size-10 items-center justify-center rounded-xl border border-primary-300/25 bg-ink-100 text-primary-300 shadow-sm"><CalendarWeek size={17} /></span>
                      <Surface variant="muted" radius="lg" padding="md" className="border border-border/60">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-primary-300">{t("map.week", { value: week.weekNumber })}</p>
                            <h3 className="mt-0.5 text-sm font-semibold text-txt-1">{week.title}</h3>
                          </div>
                          <StatusBadge variant={children.length ? "info" : "warning"} label={String(children.length)} />
                        </div>
                        {children.length > 0 ? <div className="mt-4 grid gap-2 sm:grid-cols-2">{children.map((node) => <NodeCard key={node.key} node={node} onClick={() => onEdit(node)} />)}</div> : <p className="mt-4 flex items-center gap-2 rounded-lg border border-dashed border-warning/30 bg-warning/5 px-3 py-2.5 text-xs text-warning"><WarningTriangle size={14} />{t("map.emptyWeek")}</p>}
                      </Surface>
                    </div>
                  );
                })}
              </div>
            </div>

            <aside className="min-w-0 border-t border-border/60 bg-ink-200/45 p-5 sm:p-6 xl:border-l xl:border-t-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-signal/10 text-signal"><Activity size={17} /></span>
                  <div><p className="text-xs font-semibold uppercase tracking-wide text-txt-4">{t("map.independent")}</p><h3 className="text-sm font-semibold text-txt-1">{t("map.assessments")}</h3></div>
                </div>
                <StatusBadge variant="info" label={String(unassigned.length)} />
              </div>
              {unassigned.length > 0 ? <div className="mt-4 max-h-[520px] space-y-2 overflow-y-auto pr-1">{unassigned.map((node) => <NodeCard key={node.key} node={node} onClick={() => onEdit(node)} />)}</div> : <div className="mt-4 rounded-xl border border-dashed border-border px-4 py-8 text-center"><CheckSquare size={25} className="mx-auto text-txt-4" /><p className="mt-2 text-sm text-txt-3">{t("map.noIndependent")}</p></div>}
            </aside>
          </div>
        )}
      </Surface>

      <SectionCard title={t("map.addTitle")} description={t("map.addDescription")} action={<StatusBadge variant="info" label={String(prerequisites.length)} />}>
        <Surface variant="muted" radius="lg" padding="md" className="border border-border/50">
          <div className="grid min-w-0 items-end gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_160px]">
            <label className="min-w-0 space-y-1.5 text-xs font-semibold text-txt-3"><span>{t("map.from")}</span><Combobox className="w-full" value={from} onChange={(event) => setFrom(event.target.value)} options={options} placeholder={t("map.chooseContent")} /></label>
            <span className="mb-1 hidden size-9 items-center justify-center rounded-lg border border-border bg-ink-100 text-primary-300 lg:flex"><Link2 size={15} /></span>
            <label className="min-w-0 space-y-1.5 text-xs font-semibold text-txt-3"><span>{t("map.to")}</span><Combobox className="w-full" value={to} onChange={(event) => setTo(event.target.value)} options={options.filter((option) => option.value !== from)} placeholder={t("map.chooseContent")} /></label>
            <Button className="w-full" icon={<Plus size={16} />} onClick={add} disabled={!from || !to || saving}>{t("map.add")}</Button>
          </div>
        </Surface>
        <div className="mt-5 border-t border-border/60 pt-5">
          <div className="mb-3 flex items-start gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300"><Link2 size={16} /></span>
            <div><h3 className="text-sm font-semibold text-txt-1">{t("map.connectionsTitle")}</h3><p className="mt-0.5 text-xs leading-relaxed text-txt-4">{t("map.connectionsDescription")}</p></div>
          </div>
          {prerequisites.length === 0 ? <div className="rounded-xl border border-dashed border-border bg-ink-200/35 px-4 py-3 text-sm text-txt-3">{t("map.noConnections")}</div> : <div className="grid min-w-0 gap-3 md:grid-cols-2">{prerequisites.map((edge) => {
            const source = workspace.nodes.find((node) => node.key === edge.from);
            const target = workspace.nodes.find((node) => node.key === edge.to);
            return <Surface key={`${edge.from}-${edge.to}`} variant="muted" radius="lg" padding="sm" className="flex min-w-0 items-center gap-3"><Link2 size={16} className="shrink-0 text-primary-300" /><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-txt-1" title={source?.title}>{source?.title}</p><p className="truncate text-xs text-txt-3" title={target?.title}>{t("map.unlocks", { target: target?.title })}</p></div><Button className="shrink-0" variant="outline-danger" size="xs" icon={<Trash size={13} />} onClick={() => onSave({ ...workspace.plan, prerequisites: workspace.plan.prerequisites.filter((item) => !(item.from === edge.from && item.to === edge.to)) })}>{t("map.remove")}</Button></Surface>;
          })}</div>}
        </div>
      </SectionCard>
    </div>
  );
}

function NodeCard({ node, onClick }: { node: CourseDesignNode; onClick: () => void }) {
  const { t } = useTranslation("courseDesign");
  const Icon = node.kind === "material" ? FileText : node.kind === "quiz" ? CheckSquare : node.kind === "activity" ? Activity : Book;
  return <button type="button" title={node.title} onClick={onClick} className="group flex min-w-0 w-full items-center gap-3 rounded-xl border border-border/60 bg-ink-100 p-3 text-left transition hover:-translate-y-0.5 hover:border-primary-300/40 hover:shadow-sm"><span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-300/10 text-primary-300"><Icon size={15} /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold text-txt-1">{node.title}</span><span className="mt-0.5 block text-xs text-txt-4">{t(`kinds.${node.kind}`)} · {t("map.minutes", { value: node.plannedEstimatedMinutes })}</span></span>{node.changed && <span className="size-2 rounded-full bg-warning" title={t("status.changed")} />}</button>;
}

function MapEmpty() {
  const { t } = useTranslation("courseDesign");
  return <div className="py-14 text-center"><Book size={34} className="mx-auto text-primary-300" /><h3 className="mt-4 text-base font-semibold text-txt-1">{t("map.emptyTitle")}</h3><p className="mx-auto mt-2 max-w-xl text-sm text-txt-3">{t("map.emptyDescription")}</p></div>;
}
